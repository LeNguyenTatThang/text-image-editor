import type {
  ChannelProvider,
  Message,
  MessageStatus,
} from "@/types/social-inbox";
import type {
  MessageListQuery,
  MessageRepository,
} from "../message.repository";

function cloneMessage(message: Message): Message {
  return {
    ...message,
    providerMetadata: message.providerMetadata
      ? { ...message.providerMetadata }
      : undefined,
  };
}

export class InMemoryMessageRepository implements MessageRepository {
  private readonly messages = new Map<string, Message>();

  constructor(seed: Message[] = []) {
    for (const message of seed) {
      this.messages.set(message.id, cloneMessage(message));
    }
  }

  async findById(messageId: string): Promise<Message | null> {
    const message = this.messages.get(messageId);
    return message ? cloneMessage(message) : null;
  }

  async findByExternalId(
    conversationId: string,
    externalMessageId: string
  ): Promise<Message | null> {
    for (const message of this.messages.values()) {
      if (
        message.conversationId === conversationId &&
        message.externalMessageId === externalMessageId
      ) {
        return cloneMessage(message);
      }
    }

    return null;
  }

  async findByProviderExternalId(
    provider: ChannelProvider,
    externalMessageId: string
  ): Promise<Message | null> {
    for (const message of this.messages.values()) {
      if (
        message.provider === provider &&
        message.externalMessageId === externalMessageId
      ) {
        return cloneMessage(message);
      }
    }

    return null;
  }

  async listByConversation(
    conversationId: string,
    query: MessageListQuery = {}
  ): Promise<Message[]> {
    let result = Array.from(this.messages.values()).filter(
      (message) => message.conversationId === conversationId
    );

    if (query.before) {
      const before = new Date(query.before).getTime();
      result = result.filter(
        (message) => new Date(message.createdAt).getTime() < before
      );
    }

    result.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    if (query.limit !== undefined) {
      result = result.slice(-query.limit);
    }

    return result.map(cloneMessage);
  }

  async save(message: Message): Promise<Message> {
    this.messages.set(message.id, cloneMessage(message));
    return cloneMessage(message);
  }

  async updateStatus(
    messageId: string,
    status: MessageStatus,
    error: string | null = null
  ): Promise<Message | null> {
    const current = this.messages.get(messageId);
    if (!current) return null;

    const updated: Message = {
      ...current,
      status,
      error,
    };

    this.messages.set(messageId, updated);
    return cloneMessage(updated);
  }

  async deleteByConversation(conversationId: string): Promise<void> {
    for (const [messageId, message] of this.messages) {
      if (message.conversationId === conversationId) {
        this.messages.delete(messageId);
      }
    }
  }
}
