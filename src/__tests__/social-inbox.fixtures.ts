import type {
  ChannelAccount,
  Conversation,
  Message,
} from "@/types/social-inbox";

export function makeChannelAccount(
  overrides: Partial<ChannelAccount> = {}
): ChannelAccount {
  return {
    id: "acc-1",
    provider: "facebook",
    externalAccountId: "page-1",
    accountName: "RV Page",
    accountAvatar: null,
    status: "connected",
    accessTokenRef: "vault://demo/facebook",
    connectedAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

export function makeConversation(
  overrides: Partial<Conversation> = {}
): Conversation {
  return {
    id: "conv-1",
    channelAccountId: "acc-1",
    provider: "facebook",
    externalConversationId: "ext-conv-1",
    externalContactId: "ext-contact-1",
    contactName: "Nguyễn Văn A",
    contactAvatar: null,
    lastMessage: "Xin chào",
    lastMessageAt: "2026-12-07T09:00:00.000Z",
    unreadCount: 0,
    createdAt: "2026-12-07T08:00:00.000Z",
    updatedAt: "2026-12-07T09:00:00.000Z",
    ...overrides,
  };
}

export function makeMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: "msg-1",
    conversationId: "conv-1",
    provider: "facebook",
    externalMessageId: "ext-msg-1",
    direction: "inbound",
    messageType: "text",
    content: "Hello",
    mediaUrl: null,
    status: "read",
    error: null,
    createdAt: "2026-12-07T09:00:00.000Z",
    ...overrides,
  };
}
