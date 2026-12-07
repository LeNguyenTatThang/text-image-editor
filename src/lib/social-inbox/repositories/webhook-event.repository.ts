import type {
  ChannelProvider,
  WebhookEvent,
} from "@/types/social-inbox";

export interface WebhookEventRepository {
  hasProcessed(
    provider: ChannelProvider,
    externalEventId: string
  ): Promise<boolean>;
  findByExternalId(
    provider: ChannelProvider,
    externalEventId: string
  ): Promise<WebhookEvent | null>;
  save(event: WebhookEvent): Promise<WebhookEvent>;
  markProcessed(eventId: string): Promise<void>;
  markFailed(eventId: string, error: string): Promise<void>;
}
