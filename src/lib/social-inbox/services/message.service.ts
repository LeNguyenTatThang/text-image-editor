import type { Message, MessageType } from "@/types/social-inbox";
import type { ChannelAdapterRegistry } from "../channels/registry";
import type { SendMessageResult } from "../channels/types";
import {
  ChannelUnavailableError,
  NotFoundError,
  ProviderSendError,
  SocialInboxError,
  ValidationError,
} from "../errors";
import type { ChannelAccountRepository } from "../repositories/channel-account.repository";
import type { ConversationRepository } from "../repositories/conversation.repository";
import type {
  MessageListQuery,
  MessageRepository,
} from "../repositories/message.repository";

export interface SendMessageCommand {
  conversationId: string;
  content: string;
  messageType?: MessageType;
  mediaUrl?: string | null;
}

export interface MessageServiceOptions {
  now?: () => Date;
  generateId?: () => string;
}

const defaultGenerateId = () =>
  `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export class MessageService {
  private readonly now: () => Date;
  private readonly generateId: () => string;

  constructor(
    private readonly messages: MessageRepository,
    private readonly conversations: ConversationRepository,
    private readonly channelAccounts: ChannelAccountRepository,
    private readonly adapters: ChannelAdapterRegistry,
    options: MessageServiceOptions = {}
  ) {
    this.now = options.now ?? (() => new Date());
    this.generateId = options.generateId ?? defaultGenerateId;
  }

  async listMessages(
    conversationId: string,
    query?: MessageListQuery
  ): Promise<Message[]> {
    const conversation = await this.conversations.findById(conversationId);
    if (!conversation) {
      throw new NotFoundError(`Conversation ${conversationId} not found`);
    }

    return this.messages.listByConversation(conversationId, query);
  }

  async sendMessage(command: SendMessageCommand): Promise<Message> {
    const content = command.content.trim();
    const messageType = command.messageType ?? "text";

    if (!content) {
      throw new ValidationError("Message content is required");
    }

    const conversation = await this.conversations.findById(
      command.conversationId
    );
    if (!conversation) {
      throw new NotFoundError(
        `Conversation ${command.conversationId} not found`
      );
    }

    const channelAccount = await this.channelAccounts.findById(
      conversation.channelAccountId
    );
    if (!channelAccount) {
      throw new ChannelUnavailableError(
        `Channel account ${conversation.channelAccountId} not found`
      );
    }
    if (channelAccount.status !== "connected") {
      throw new ChannelUnavailableError(
        `Channel account ${channelAccount.id} is ${channelAccount.status}`
      );
    }

    const adapter = this.adapters.get(conversation.provider);
    if (!adapter.canSendMessage(channelAccount)) {
      throw new ChannelUnavailableError(
        `Channel adapter cannot send messages for account ${channelAccount.id}`
      );
    }

    // Persist the pending state before calling the provider so that a crash
    // cannot produce an invisible outbound message.
    const pending = await this.messages.save({
      id: this.generateId(),
      conversationId: conversation.id,
      provider: conversation.provider,
      externalMessageId: null,
      direction: "outbound",
      messageType,
      content,
      mediaUrl: command.mediaUrl ?? null,
      status: "pending",
      error: null,
      createdAt: this.now().toISOString(),
    });

    let providerResult: SendMessageResult;
    try {
      providerResult = await adapter.sendMessage({
        channelAccount,
        externalConversationId: conversation.externalConversationId,
        externalRecipientId: conversation.externalContactId,
        content,
        messageType,
        mediaUrl: command.mediaUrl ?? null,
      });
    } catch (error) {
      const providerError =
        error instanceof Error ? error.message : "Unknown provider error";
      await this.messages.updateStatus(pending.id, "failed", providerError);

      if (error instanceof SocialInboxError) throw error;
      throw new ProviderSendError(providerError);
    }

    // Only record the provider message id and sent status after the adapter
    // confirms success; the pending row never claims to be delivered.
    const sent = await this.messages.save({
      ...pending,
      externalMessageId: providerResult.externalMessageId,
      status: providerResult.status,
      error: null,
    });

    await this.conversations.updateLastMessage({
      conversationId: conversation.id,
      lastMessage: content,
      lastMessageAt: this.now().toISOString(),
      incrementUnread: false,
    });

    return sent;
  }
}
