import type {
  ChannelProvider,
  Message,
  MessageStatus,
} from "@/types/social-inbox";

export interface MessageListQuery {
  limit?: number;
  before?: string;
}

export interface MessageRepository {
  findById(messageId: string): Promise<Message | null>;
  findByExternalId(
    conversationId: string,
    externalMessageId: string
  ): Promise<Message | null>;
  findByProviderExternalId(
    provider: ChannelProvider,
    externalMessageId: string
  ): Promise<Message | null>;
  listByConversation(
    conversationId: string,
    query?: MessageListQuery
  ): Promise<Message[]>;
  save(message: Message): Promise<Message>;
  updateStatus(
    messageId: string,
    status: MessageStatus,
    error?: string | null
  ): Promise<Message | null>;
  deleteByConversation(conversationId: string): Promise<void>;
}
