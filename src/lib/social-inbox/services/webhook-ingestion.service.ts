import type {
  ChannelAccount,
  ChannelProvider,
  WebhookEventStatus,
} from "@/types/social-inbox";
import type { ChannelAdapterRegistry } from "../channels/registry";
import type {
  NormalizedWebhookEvent,
  NormalizedWebhookEventKind,
} from "../channels/types";
import {
  ChannelUnavailableError,
  NotFoundError,
  SocialInboxError,
  ValidationError,
} from "../errors";
import type { ChannelAccountRepository } from "../repositories/channel-account.repository";
import type { ConversationRepository } from "../repositories/conversation.repository";
import type { MessageRepository } from "../repositories/message.repository";
import type { WebhookEventRepository } from "../repositories/webhook-event.repository";

export interface IngestWebhookInput {
  provider: ChannelProvider;
  /**
   * Optional explicit account resolution. Real providers usually identify the
   * account in the payload; this is useful for demos and per-account endpoints.
   */
  channelAccountId?: string;
  headers: Record<string, string | undefined>;
  rawBody: string;
  query?: Record<string, string | undefined>;
}

export interface WebhookEventResult {
  externalEventId: string;
  kind: NormalizedWebhookEventKind;
  status: WebhookEventStatus;
  duplicate: boolean;
  error: string | null;
}

export interface WebhookIngestionResult {
  events: WebhookEventResult[];
  processed: number;
  duplicates: number;
  failed: number;
}

export interface WebhookIngestionServiceOptions {
  now?: () => Date;
  generateId?: () => string;
}

const defaultGenerateId = () =>
  `wh-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export class WebhookIngestionService {
  private readonly now: () => Date;
  private readonly generateId: () => string;

  constructor(
    private readonly webhookEvents: WebhookEventRepository,
    private readonly conversations: ConversationRepository,
    private readonly messages: MessageRepository,
    private readonly channelAccounts: ChannelAccountRepository,
    private readonly adapters: ChannelAdapterRegistry,
    options: WebhookIngestionServiceOptions = {}
  ) {
    this.now = options.now ?? (() => new Date());
    this.generateId = options.generateId ?? defaultGenerateId;
  }

  async ingest(input: IngestWebhookInput): Promise<WebhookIngestionResult> {
    const adapter = this.adapters.get(input.provider);

    const verified = await adapter.verifyWebhook({
      headers: input.headers,
      rawBody: input.rawBody,
    });

    if (!verified) {
      throw new ValidationError("Invalid webhook signature");
    }

    let normalizedEvents: NormalizedWebhookEvent[];
    try {
      normalizedEvents = await adapter.parseWebhook({
        headers: input.headers,
        rawBody: input.rawBody,
        query: input.query,
      });
    } catch (error) {
      if (error instanceof SocialInboxError) throw error;
      throw new ValidationError("Invalid webhook payload");
    }

    const events: WebhookEventResult[] = [];
    for (const event of normalizedEvents) {
      events.push(await this.processEvent(event, input.channelAccountId));
    }

    return {
      events,
      processed: events.filter(
        (event) => event.status === "processed" && !event.duplicate
      ).length,
      duplicates: events.filter((event) => event.duplicate).length,
      failed: events.filter((event) => event.status === "failed").length,
    };
  }

  private async processEvent(
    event: NormalizedWebhookEvent,
    channelAccountId?: string
  ): Promise<WebhookEventResult> {
    const alreadyProcessed = await this.webhookEvents.hasProcessed(
      event.provider,
      event.externalEventId
    );

    if (alreadyProcessed) {
      return {
        externalEventId: event.externalEventId,
        kind: event.kind,
        status: "processed",
        duplicate: true,
        error: null,
      };
    }

    const existingEvent = await this.webhookEvents.findByExternalId(
      event.provider,
      event.externalEventId
    );
    const eventId = existingEvent?.id ?? this.generateId();
    const receivedAt = existingEvent?.receivedAt ?? this.now().toISOString();

    await this.webhookEvents.save({
      id: eventId,
      provider: event.provider,
      externalEventId: event.externalEventId,
      status: "received",
      payload: event.raw,
      error: null,
      receivedAt,
      processedAt: null,
    });

    try {
      if (event.kind === "inbound_message") {
        await this.processInboundMessage(event, channelAccountId);
      } else if (event.kind === "message_status") {
        await this.processStatusUpdate(event);
      }

      await this.webhookEvents.markProcessed(eventId);

      return {
        externalEventId: event.externalEventId,
        kind: event.kind,
        status: "processed",
        duplicate: false,
        error: null,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unknown webhook processing error";

      await this.webhookEvents.markFailed(eventId, message);

      return {
        externalEventId: event.externalEventId,
        kind: event.kind,
        status: "failed",
        duplicate: false,
        error: message,
      };
    }
  }

  private async processInboundMessage(
    event: NormalizedWebhookEvent,
    channelAccountId?: string
  ): Promise<void> {
    const inbound = event.inboundMessage;
    if (!inbound) {
      throw new ValidationError(
        "Webhook event is missing the inbound message payload"
      );
    }

    const account = await this.resolveAccount(
      event.provider,
      inbound.externalAccountId,
      channelAccountId
    );

    let conversation = await this.conversations.findByExternalId(
      account.id,
      inbound.externalConversationId
    );

    if (!conversation) {
      const now = this.now().toISOString();
      conversation = await this.conversations.save({
        id: this.generateId(),
        channelAccountId: account.id,
        provider: event.provider,
        externalConversationId: inbound.externalConversationId,
        externalContactId: inbound.externalContactId,
        contactName: inbound.contactName,
        contactAvatar: inbound.contactAvatar,
        lastMessage: "",
        lastMessageAt: inbound.createdAt,
        unreadCount: 0,
        createdAt: now,
        updatedAt: now,
        providerMetadata: inbound.providerMetadata,
      });
    } else if (
      conversation.contactName !== inbound.contactName ||
      conversation.contactAvatar !== inbound.contactAvatar
    ) {
      conversation = await this.conversations.save({
        ...conversation,
        contactName: inbound.contactName,
        contactAvatar: inbound.contactAvatar,
        updatedAt: this.now().toISOString(),
      });
    }

    const existingMessage = await this.messages.findByExternalId(
      conversation.id,
      inbound.externalMessageId
    );

    if (existingMessage) return;

    await this.messages.save({
      id: this.generateId(),
      conversationId: conversation.id,
      provider: event.provider,
      externalMessageId: inbound.externalMessageId,
      direction: "inbound",
      messageType: inbound.messageType,
      content: inbound.content,
      mediaUrl: inbound.mediaUrl,
      status: "read",
      error: null,
      createdAt: inbound.createdAt,
      providerMetadata: inbound.providerMetadata,
    });

    await this.conversations.updateLastMessage({
      conversationId: conversation.id,
      lastMessage: inbound.content,
      lastMessageAt: inbound.createdAt,
      incrementUnread: true,
    });
  }

  private async processStatusUpdate(
    event: NormalizedWebhookEvent
  ): Promise<void> {
    const statusUpdate = event.statusUpdate;
    if (!statusUpdate) {
      throw new ValidationError(
        "Webhook event is missing the message status payload"
      );
    }

    const message = await this.messages.findByProviderExternalId(
      event.provider,
      statusUpdate.externalMessageId
    );

    if (!message) {
      throw new NotFoundError(
        `Message ${statusUpdate.externalMessageId} not found for status update`
      );
    }

    await this.messages.updateStatus(message.id, statusUpdate.status, null);
  }

  private async resolveAccount(
    provider: ChannelProvider,
    externalAccountId: string | null | undefined,
    channelAccountId?: string
  ): Promise<ChannelAccount> {
    const account = channelAccountId
      ? await this.channelAccounts.findById(channelAccountId)
      : externalAccountId
        ? await this.channelAccounts.findByProviderAccount(
            provider,
            externalAccountId
          )
        : null;

    if (!account) {
      throw new ChannelUnavailableError(
        `No channel account found for ${provider} webhook event`
      );
    }

    if (account.provider !== provider) {
      throw new ValidationError(
        `Channel account ${account.id} does not belong to ${provider}`
      );
    }

    return account;
  }
}
