export const CHANNEL_PROVIDERS = ["facebook", "instagram", "zalo"] as const;

export type ChannelProvider = (typeof CHANNEL_PROVIDERS)[number];

export type ChannelAccountStatus = "connected" | "disconnected" | "error";

export type MessageDirection = "inbound" | "outbound";

export type MessageType = "text" | "image" | "file" | "unsupported";

export type MessageStatus = "pending" | "sent" | "delivered" | "read" | "failed";

export type ProviderFilter = ChannelProvider | "all";

export interface ChannelAccount {
  id: string;
  provider: ChannelProvider;
  externalAccountId: string;
  accountName: string;
  accountAvatar: string | null;
  status: ChannelAccountStatus;
  /**
   * Reference to a server-side secret store (vault / env / encrypted column).
   * Never put the raw access token in client state.
   */
  accessTokenRef: string;
  connectedAt: string;
  updatedAt: string;
}

export interface Conversation {
  id: string;
  channelAccountId: string;
  provider: ChannelProvider;
  externalConversationId: string;
  externalContactId: string;
  contactName: string;
  contactAvatar: string | null;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
  providerMetadata?: Record<string, unknown>;
}

export interface Message {
  id: string;
  conversationId: string;
  provider: ChannelProvider;
  externalMessageId: string | null;
  direction: MessageDirection;
  messageType: MessageType;
  content: string;
  mediaUrl: string | null;
  status: MessageStatus;
  error: string | null;
  createdAt: string;
  providerMetadata?: Record<string, unknown>;
}

export type WebhookEventStatus = "received" | "processed" | "failed";

export interface WebhookEvent {
  id: string;
  provider: ChannelProvider;
  externalEventId: string;
  status: WebhookEventStatus;
  payload: unknown;
  error: string | null;
  receivedAt: string;
  processedAt: string | null;
}
