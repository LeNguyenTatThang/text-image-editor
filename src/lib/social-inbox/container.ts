import {
  CHANNEL_PROVIDERS,
  type ChannelAccount,
  type Conversation,
  type Message,
} from "@/types/social-inbox";
import { MockChannelAdapter } from "./channels/adapters/mock.adapter";
import { ChannelAdapterRegistry } from "./channels/registry";
import type { ChannelAdapter } from "./channels/types";
import type { RealtimeProvider } from "./realtime/types";
import { InMemoryRealtimeProvider } from "./realtime/in-memory-realtime.provider";
import type { ChannelAccountRepository } from "./repositories/channel-account.repository";
import type { ConversationRepository } from "./repositories/conversation.repository";
import type { MessageRepository } from "./repositories/message.repository";
import type { WebhookEventRepository } from "./repositories/webhook-event.repository";
import { InMemoryChannelAccountRepository } from "./repositories/in-memory/in-memory-channel-account.repository";
import { InMemoryConversationRepository } from "./repositories/in-memory/in-memory-conversation.repository";
import { InMemoryMessageRepository } from "./repositories/in-memory/in-memory-message.repository";
import { InMemoryWebhookEventRepository } from "./repositories/in-memory/in-memory-webhook-event.repository";
import { ChannelAccountService } from "./services/channel-account.service";
import { ConversationService } from "./services/conversation.service";
import { MessageService } from "./services/message.service";
import { WebhookIngestionService } from "./services/webhook-ingestion.service";

export interface SocialInboxContainerOptions {
  conversations?: Conversation[];
  messages?: Message[];
  channelAccounts?: ChannelAccount[];
  adapters?: ChannelAdapter[];
  now?: () => Date;
  generateId?: () => string;
}

export interface SocialInboxContainer {
  conversations: ConversationRepository;
  messages: MessageRepository;
  channelAccounts: ChannelAccountRepository;
  webhookEvents: WebhookEventRepository;
  adapters: ChannelAdapterRegistry;
  realtime: RealtimeProvider;
  services: {
    channelAccounts: ChannelAccountService;
    conversations: ConversationService;
    messages: MessageService;
    webhooks: WebhookIngestionService;
  };
}

/**
 * In-memory composition root for local development and tests.
 * It is not durable and must not be presented as a production message store.
 */
export function createInMemorySocialInboxContainer(
  options: SocialInboxContainerOptions = {}
): SocialInboxContainer {
  const conversations = new InMemoryConversationRepository(options.conversations);
  const messages = new InMemoryMessageRepository(options.messages);
  const channelAccounts = new InMemoryChannelAccountRepository(
    options.channelAccounts
  );
  const webhookEvents = new InMemoryWebhookEventRepository();

  const adapterRegistry = new ChannelAdapterRegistry();
  const adapters: ChannelAdapter[] =
    options.adapters ??
    CHANNEL_PROVIDERS.map(
      (provider) => new MockChannelAdapter({ provider, now: options.now })
    );

  for (const adapter of adapters) {
    adapterRegistry.register(adapter);
  }

  return {
    conversations,
    messages,
    channelAccounts,
    webhookEvents,
    adapters: adapterRegistry,
    realtime: new InMemoryRealtimeProvider(),
    services: {
      channelAccounts: new ChannelAccountService(channelAccounts, options.now),
      conversations: new ConversationService(conversations),
      messages: new MessageService(
        messages,
        conversations,
        channelAccounts,
        adapterRegistry,
        { now: options.now, generateId: options.generateId }
      ),
      webhooks: new WebhookIngestionService(
        webhookEvents,
        conversations,
        messages,
        channelAccounts,
        adapterRegistry,
        { now: options.now, generateId: options.generateId }
      ),
    },
  };
}
