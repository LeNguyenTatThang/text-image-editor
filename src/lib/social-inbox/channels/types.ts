import type {
  ChannelAccount,
  ChannelProvider,
  MessageStatus,
  MessageType,
} from "@/types/social-inbox";

export interface SendMessageInput {
  channelAccount: ChannelAccount;
  externalConversationId: string;
  externalRecipientId: string;
  content: string;
  messageType: MessageType;
  mediaUrl?: string | null;
}

export interface SendMessageResult {
  externalMessageId: string;
  status: MessageStatus;
  sentAt: string;
}

export interface WebhookVerificationInput {
  headers: Record<string, string | undefined>;
  rawBody: string;
}

export interface WebhookPayload extends WebhookVerificationInput {
  query?: Record<string, string | undefined>;
}

export interface NormalizedInboundMessage {
  externalAccountId?: string | null;
  externalConversationId: string;
  externalContactId: string;
  contactName: string;
  contactAvatar: string | null;
  externalMessageId: string;
  content: string;
  messageType: MessageType;
  mediaUrl: string | null;
  createdAt: string;
  providerMetadata?: Record<string, unknown>;
}

export interface NormalizedStatusUpdate {
  externalMessageId: string;
  status: MessageStatus;
}

export type NormalizedWebhookEventKind =
  | "inbound_message"
  | "message_status"
  | "unsupported";

export interface NormalizedWebhookEvent {
  provider: ChannelProvider;
  externalEventId: string;
  kind: NormalizedWebhookEventKind;
  occurredAt: string;
  inboundMessage?: NormalizedInboundMessage;
  statusUpdate?: NormalizedStatusUpdate;
  raw: unknown;
}

export interface ChannelAdapter {
  readonly provider: ChannelProvider;
  canSendMessage(channelAccount: ChannelAccount): boolean;
  sendMessage(input: SendMessageInput): Promise<SendMessageResult>;
  verifyWebhook(input: WebhookVerificationInput): Promise<boolean>;
  /**
   * GET subscription handshake. Returns the hub.challenge value when valid.
   */
  verifySubscription?(
    query: Record<string, string | undefined>
  ): string | null;
  parseWebhook(input: WebhookPayload): Promise<NormalizedWebhookEvent[]>;
}
