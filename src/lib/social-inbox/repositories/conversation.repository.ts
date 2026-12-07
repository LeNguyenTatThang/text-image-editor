import type { ChannelProvider, Conversation } from "@/types/social-inbox";

export interface ConversationListQuery {
  provider?: ChannelProvider | "all";
  search?: string;
  limit?: number;
  offset?: number;
}

export interface UpdateConversationLastMessageInput {
  conversationId: string;
  lastMessage: string;
  lastMessageAt: string;
  incrementUnread?: boolean;
}

export interface ConversationRepository {
  findById(conversationId: string): Promise<Conversation | null>;
  findByExternalId(
    channelAccountId: string,
    externalConversationId: string
  ): Promise<Conversation | null>;
  list(query?: ConversationListQuery): Promise<Conversation[]>;
  save(conversation: Conversation): Promise<Conversation>;
  updateLastMessage(
    input: UpdateConversationLastMessageInput
  ): Promise<Conversation | null>;
  markRead(conversationId: string): Promise<void>;
  delete(conversationId: string): Promise<void>;
}
