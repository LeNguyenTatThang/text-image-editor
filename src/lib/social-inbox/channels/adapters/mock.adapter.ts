import type { ChannelProvider } from "@/types/social-inbox";
import { ProviderSendError, ValidationError } from "../../errors";
import type {
  ChannelAdapter,
  NormalizedWebhookEvent,
  SendMessageInput,
  SendMessageResult,
  WebhookPayload,
  WebhookVerificationInput,
} from "../types";

export interface MockChannelAdapterOptions {
  provider?: ChannelProvider;
  webhookSecret?: string;
  simulateSendFailure?: boolean;
  now?: () => Date;
  generateId?: () => string;
}

interface DemoWebhookBody {
  eventId?: string;
  accountId?: string;
  conversationId?: string;
  contactId?: string;
  contactName?: string;
  messageId?: string;
  text?: string;
  createdAt?: string;
}

const defaultGenerateId = () =>
  `mock-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Demo adapter used to exercise the application layer without provider
 * credentials. It deliberately does not call any network API.
 */
export class MockChannelAdapter implements ChannelAdapter {
  readonly provider: ChannelProvider;

  private readonly webhookSecret: string;
  private readonly simulateSendFailure: boolean;
  private readonly now: () => Date;
  private readonly generateId: () => string;

  constructor(options: MockChannelAdapterOptions = {}) {
    this.provider = options.provider ?? "facebook";
    this.webhookSecret = options.webhookSecret ?? "demo-secret";
    this.simulateSendFailure = options.simulateSendFailure ?? false;
    this.now = options.now ?? (() => new Date());
    this.generateId = options.generateId ?? defaultGenerateId;
  }

  canSendMessage(): boolean {
    return true;
  }

  async sendMessage(input: SendMessageInput): Promise<SendMessageResult> {
    if (!input.content.trim()) {
      throw new ValidationError("Message content is required");
    }

    if (this.simulateSendFailure) {
      throw new ProviderSendError("Mock adapter: simulated provider failure");
    }

    return {
      externalMessageId: this.generateId(),
      status: "sent",
      sentAt: this.now().toISOString(),
    };
  }

  async verifyWebhook(input: WebhookVerificationInput): Promise<boolean> {
    const signature =
      input.headers["x-demo-signature"] ?? input.headers["X-Demo-Signature"];
    return signature === this.webhookSecret;
  }

  async parseWebhook(input: WebhookPayload): Promise<NormalizedWebhookEvent[]> {
    if (!(await this.verifyWebhook(input))) {
      throw new ValidationError("Invalid webhook signature");
    }

    const body = JSON.parse(input.rawBody) as DemoWebhookBody;

    if (!body.eventId || !body.conversationId || !body.messageId) {
      throw new ValidationError("Invalid webhook payload");
    }

    const occurredAt = body.createdAt ?? this.now().toISOString();

    return [
      {
        provider: this.provider,
        externalEventId: body.eventId,
        kind: "inbound_message",
        occurredAt,
        inboundMessage: {
          externalAccountId: body.accountId ?? null,
          externalConversationId: body.conversationId,
          externalContactId: body.contactId ?? "unknown-contact",
          contactName: body.contactName ?? "Khách hàng",
          contactAvatar: null,
          externalMessageId: body.messageId,
          content: body.text ?? "",
          messageType: "text",
          mediaUrl: null,
          createdAt: occurredAt,
          providerMetadata: { mock: true },
        },
        raw: body,
      },
    ];
  }
}
