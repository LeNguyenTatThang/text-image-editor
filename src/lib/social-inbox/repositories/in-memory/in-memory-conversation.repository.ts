import type { Conversation } from "@/types/social-inbox";
import type {
  ConversationListQuery,
  ConversationRepository,
  UpdateConversationLastMessageInput,
} from "../conversation.repository";

function cloneConversation(conversation: Conversation): Conversation {
  return {
    ...conversation,
    providerMetadata: conversation.providerMetadata
      ? { ...conversation.providerMetadata }
      : undefined,
  };
}

export class InMemoryConversationRepository implements ConversationRepository {
  private readonly conversations = new Map<string, Conversation>();

  constructor(seed: Conversation[] = []) {
    for (const conversation of seed) {
      this.conversations.set(conversation.id, cloneConversation(conversation));
    }
  }

  async findById(conversationId: string): Promise<Conversation | null> {
    const conversation = this.conversations.get(conversationId);
    return conversation ? cloneConversation(conversation) : null;
  }

  async findByExternalId(
    channelAccountId: string,
    externalConversationId: string
  ): Promise<Conversation | null> {
    for (const conversation of this.conversations.values()) {
      if (
        conversation.channelAccountId === channelAccountId &&
        conversation.externalConversationId === externalConversationId
      ) {
        return cloneConversation(conversation);
      }
    }

    return null;
  }

  async list(query: ConversationListQuery = {}): Promise<Conversation[]> {
    let result = Array.from(this.conversations.values());

    if (query.provider && query.provider !== "all") {
      result = result.filter(
        (conversation) => conversation.provider === query.provider
      );
    }

    const search = query.search?.trim().toLowerCase();
    if (search) {
      result = result.filter(
        (conversation) =>
          conversation.contactName.toLowerCase().includes(search) ||
          conversation.lastMessage.toLowerCase().includes(search)
      );
    }

    result.sort(
      (a, b) =>
        new Date(b.lastMessageAt).getTime() -
        new Date(a.lastMessageAt).getTime()
    );

    const offset = query.offset ?? 0;
    const paged =
      query.limit === undefined
        ? result.slice(offset)
        : result.slice(offset, offset + query.limit);

    return paged.map(cloneConversation);
  }

  async save(conversation: Conversation): Promise<Conversation> {
    this.conversations.set(conversation.id, cloneConversation(conversation));
    return cloneConversation(conversation);
  }

  async updateLastMessage(
    input: UpdateConversationLastMessageInput
  ): Promise<Conversation | null> {
    const current = this.conversations.get(input.conversationId);
    if (!current) return null;

    const updated: Conversation = {
      ...current,
      lastMessage: input.lastMessage,
      lastMessageAt: input.lastMessageAt,
      updatedAt: input.lastMessageAt,
      unreadCount: input.incrementUnread
        ? current.unreadCount + 1
        : current.unreadCount,
    };

    this.conversations.set(updated.id, updated);
    return cloneConversation(updated);
  }

  async markRead(conversationId: string): Promise<void> {
    const current = this.conversations.get(conversationId);
    if (!current) return;

    this.conversations.set(conversationId, {
      ...current,
      unreadCount: 0,
    });
  }

  async delete(conversationId: string): Promise<void> {
    this.conversations.delete(conversationId);
  }
}
