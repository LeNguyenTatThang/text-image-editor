import type { ChannelAccount, MessageType } from "@/types/social-inbox";
import { ProviderSendError, ValidationError } from "../../errors";
import { verifyMetaSignature, verifyMetaSubscription } from "../meta-webhook";
import type {
  ChannelAdapter,
  NormalizedWebhookEvent,
  SendMessageInput,
  SendMessageResult,
  WebhookPayload,
  WebhookVerificationInput,
} from "../types";

const DEFAULT_GRAPH_API_VERSION = "v27.0";
const DEFAULT_GRAPH_BASE_URL = "https://graph.facebook.com";

const IMAGE_ATTACHMENT_TYPES = new Set([
  "image",
  "sticker",
  "reel",
  "ig_reel",
  "post",
  "ig_post",
]);

const FILE_ATTACHMENT_TYPES = new Set(["file", "audio", "video"]);

export interface FacebookMessengerAdapterOptions {
  /**
   * Meta app secret. Used server-side only for X-Hub-Signature-256 checks.
   */
  appSecret: string;
  /**
   * Value configured in the Meta App Dashboard webhook Verify Token field.
   */
  verifyToken: string;
  /**
   * Resolves the Page access token from the account's accessTokenRef.
   * Never return or log the token outside the server request scope.
   */
  getAccessToken: (account: ChannelAccount) => Promise<string> | string;
  graphApiVersion?: string;
  graphBaseUrl?: string;
  fetch?: typeof fetch;
  now?: () => Date;
}

interface FacebookEntry {
  id?: string;
  time?: number;
  messaging?: FacebookMessagingEvent[];
}

interface FacebookMessagingEvent {
  sender?: { id?: string };
  recipient?: { id?: string };
  timestamp?: number;
  message?: FacebookMessage;
  delivery?: FacebookDelivery;
}

interface FacebookMessage {
  mid?: string;
  text?: string;
  is_echo?: boolean;
  attachments?: FacebookAttachment[];
}

interface FacebookAttachment {
  type?: string;
  payload?: {
    url?: string;
    title?: string;
  };
}

interface FacebookDelivery {
  mids?: string[];
  watermark?: number;
}

interface FacebookWebhookPayload {
  object?: string;
  entry?: FacebookEntry[];
}

interface GraphSendResponse {
  recipient_id?: string;
  message_id?: string;
  error?: {
    message?: string;
    type?: string;
    code?: number;
    error_subcode?: number;
    fbtrace_id?: string;
  };
}

function toIsoString(timestamp: number | undefined, fallback: Date): string {
  if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) {
    return fallback.toISOString();
  }

  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? fallback.toISOString() : date.toISOString();
}

function resolveMessageType(
  attachmentType: string | undefined,
  hasText: boolean
): MessageType {
  if (!attachmentType) return hasText ? "text" : "unsupported";
  if (IMAGE_ATTACHMENT_TYPES.has(attachmentType)) return "image";
  if (FILE_ATTACHMENT_TYPES.has(attachmentType)) return "file";
  return "unsupported";
}

/**
 * Official Facebook Messenger Platform adapter foundation.
 *
 * It maps the documented Graph API Send endpoint and Meta Webhooks payloads.
 * Credentials are injected; this adapter makes no network calls until
 * sendMessage is invoked with a resolved Page access token.
 */
export class FacebookMessengerAdapter implements ChannelAdapter {
  readonly provider = "facebook" as const;

  private readonly appSecret: string;
  private readonly verifyToken: string;
  private readonly getAccessToken: (
    account: ChannelAccount
  ) => Promise<string> | string;
  private readonly graphApiVersion: string;
  private readonly graphBaseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => Date;

  constructor(options: FacebookMessengerAdapterOptions) {
    if (!options.appSecret) {
      throw new ValidationError("Facebook app secret is required");
    }
    if (!options.verifyToken) {
      throw new ValidationError("Facebook verify token is required");
    }

    this.appSecret = options.appSecret;
    this.verifyToken = options.verifyToken;
    this.getAccessToken = options.getAccessToken;
    this.graphApiVersion =
      options.graphApiVersion ?? DEFAULT_GRAPH_API_VERSION;
    this.graphBaseUrl = (options.graphBaseUrl ?? DEFAULT_GRAPH_BASE_URL).replace(
      /\/+$/,
      ""
    );
    this.fetchImpl = options.fetch ?? fetch;
    this.now = options.now ?? (() => new Date());
  }

  canSendMessage(channelAccount: ChannelAccount): boolean {
    return (
      channelAccount.provider === this.provider &&
      channelAccount.status === "connected"
    );
  }

  async sendMessage(input: SendMessageInput): Promise<SendMessageResult> {
    if (input.channelAccount.provider !== this.provider) {
      throw new ValidationError(
        `Facebook adapter cannot send for ${input.channelAccount.provider}`
      );
    }

    const message = this.buildMessage(input);
    const accessToken = await this.getAccessToken(input.channelAccount);
    const url = `${this.graphBaseUrl}/${this.graphApiVersion}/${encodeURIComponent(
      input.channelAccount.externalAccountId
    )}/messages`;

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          recipient: { id: input.externalRecipientId },
          messaging_type: "RESPONSE",
          message,
        }),
      });
    } catch (error) {
      throw new ProviderSendError(
        error instanceof Error ? error.message : "Graph API request failed"
      );
    }

    let data: GraphSendResponse;
    try {
      data = (await response.json()) as GraphSendResponse;
    } catch {
      data = {};
    }

    if (!response.ok || data.error) {
      throw new ProviderSendError(
        data.error?.message ?? `Graph API returned HTTP ${response.status}`
      );
    }

    if (!data.message_id) {
      throw new ProviderSendError(
        "Graph API response did not include message_id"
      );
    }

    return {
      externalMessageId: data.message_id,
      status: "sent",
      sentAt: this.now().toISOString(),
    };
  }

  async verifyWebhook(input: WebhookVerificationInput): Promise<boolean> {
    return verifyMetaSignature(input, this.appSecret);
  }

  verifySubscription(
    query: Record<string, string | undefined>
  ): string | null {
    return verifyMetaSubscription(query, this.verifyToken);
  }

  async parseWebhook(
    input: WebhookPayload
  ): Promise<NormalizedWebhookEvent[]> {
    if (!(await this.verifyWebhook(input))) {
      throw new ValidationError("Invalid webhook signature");
    }

    let payload: FacebookWebhookPayload;
    try {
      payload = JSON.parse(input.rawBody) as FacebookWebhookPayload;
    } catch {
      throw new ValidationError("Invalid webhook payload");
    }

    if (payload.object !== "page") {
      throw new ValidationError("Unsupported webhook object");
    }

    const fallbackDate = this.now();
    const events: NormalizedWebhookEvent[] = [];

    for (const entry of payload.entry ?? []) {
      const pageId = entry.id ?? null;

      for (const item of entry.messaging ?? []) {
        const occurredAt = toIsoString(
          item.timestamp ?? entry.time,
          fallbackDate
        );

        if (item.message && !item.message.is_echo) {
          const event = this.normalizeInboundMessage(
            item,
            pageId,
            occurredAt
          );
          if (event) events.push(event);
          continue;
        }

        for (const mid of item.delivery?.mids ?? []) {
          if (!mid) continue;

          events.push({
            provider: this.provider,
            externalEventId: `delivery:${mid}`,
            kind: "message_status",
            occurredAt,
            statusUpdate: {
              externalMessageId: mid,
              status: "delivered",
            },
            raw: item,
          });
        }
      }
    }

    return events;
  }

  private buildMessage(input: SendMessageInput): Record<string, unknown> {
    if (input.messageType === "text") {
      if (!input.content.trim()) {
        throw new ValidationError("Message content is required");
      }
      return { text: input.content };
    }

    if (input.messageType === "image" || input.messageType === "file") {
      if (!input.mediaUrl) {
        throw new ValidationError(
          `mediaUrl is required for ${input.messageType} messages`
        );
      }

      return {
        attachment: {
          type: input.messageType,
          payload: { url: input.mediaUrl },
        },
      };
    }

    throw new ValidationError(
      `Unsupported Facebook message type: ${input.messageType}`
    );
  }

  private normalizeInboundMessage(
    item: FacebookMessagingEvent,
    pageId: string | null,
    occurredAt: string
  ): NormalizedWebhookEvent | null {
    const message = item.message;
    const senderId = item.sender?.id;

    if (!message?.mid || !senderId) return null;

    const attachments = message.attachments ?? [];
    const firstAttachment = attachments[0];
    const attachmentType = firstAttachment?.type;
    const messageType = resolveMessageType(
      attachmentType,
      Boolean(message.text?.trim())
    );

    const content =
      message.text?.trim() ||
      firstAttachment?.payload?.title ||
      firstAttachment?.payload?.url ||
      (attachments.length > 0 ? "Tệp đính kèm" : "");

    return {
      provider: this.provider,
      externalEventId: message.mid,
      kind: "inbound_message",
      occurredAt,
      inboundMessage: {
        externalAccountId: pageId ?? item.recipient?.id ?? null,
        externalConversationId: senderId,
        externalContactId: senderId,
        contactName: "Khách Messenger",
        contactAvatar: null,
        externalMessageId: message.mid,
        content,
        messageType,
        mediaUrl: firstAttachment?.payload?.url ?? null,
        createdAt: occurredAt,
        providerMetadata: {
          pageId,
          senderId,
          recipientId: item.recipient?.id ?? null,
          attachmentTypes: attachments
            .map((attachment) => attachment.type)
            .filter((type): type is string => Boolean(type)),
        },
      },
      raw: item,
    };
  }
}
