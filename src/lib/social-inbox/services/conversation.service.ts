import type { Conversation } from "@/types/social-inbox";
import { NotFoundError } from "../errors";
import type {
  ConversationListQuery,
  ConversationRepository,
} from "../repositories/conversation.repository";

export class ConversationService {
  constructor(private readonly conversations: ConversationRepository) {}

  list(query?: ConversationListQuery): Promise<Conversation[]> {
    return this.conversations.list(query);
  }

  async getById(conversationId: string): Promise<Conversation> {
    const conversation = await this.conversations.findById(conversationId);
    if (!conversation) {
      throw new NotFoundError(`Conversation ${conversationId} not found`);
    }

    return conversation;
  }

  async markRead(conversationId: string): Promise<Conversation> {
    await this.getById(conversationId);
    await this.conversations.markRead(conversationId);
    return this.getById(conversationId);
  }
}
