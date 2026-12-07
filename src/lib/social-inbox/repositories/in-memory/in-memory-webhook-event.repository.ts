import type {
  ChannelProvider,
  WebhookEvent,
} from "@/types/social-inbox";
import type { WebhookEventRepository } from "../webhook-event.repository";

function cloneEvent(event: WebhookEvent): WebhookEvent {
  return { ...event };
}

function eventKey(provider: ChannelProvider, externalEventId: string): string {
  return `${provider}:${externalEventId}`;
}

export class InMemoryWebhookEventRepository implements WebhookEventRepository {
  private readonly events = new Map<string, WebhookEvent>();

  constructor(seed: WebhookEvent[] = []) {
    for (const event of seed) {
      this.events.set(eventKey(event.provider, event.externalEventId), cloneEvent(event));
    }
  }

  async hasProcessed(
    provider: ChannelProvider,
    externalEventId: string
  ): Promise<boolean> {
    const event = this.events.get(eventKey(provider, externalEventId));
    return event?.status === "processed";
  }

  async findByExternalId(
    provider: ChannelProvider,
    externalEventId: string
  ): Promise<WebhookEvent | null> {
    const event = this.events.get(eventKey(provider, externalEventId));
    return event ? cloneEvent(event) : null;
  }

  async save(event: WebhookEvent): Promise<WebhookEvent> {
    this.events.set(eventKey(event.provider, event.externalEventId), cloneEvent(event));
    return cloneEvent(event);
  }

  async markProcessed(eventId: string): Promise<void> {
    const event = this.findEventById(eventId);
    if (!event) return;

    this.events.set(eventKey(event.provider, event.externalEventId), {
      ...event,
      status: "processed",
      error: null,
      processedAt: new Date().toISOString(),
    });
  }

  async markFailed(eventId: string, error: string): Promise<void> {
    const event = this.findEventById(eventId);
    if (!event) return;

    this.events.set(eventKey(event.provider, event.externalEventId), {
      ...event,
      status: "failed",
      error,
      processedAt: new Date().toISOString(),
    });
  }

  private findEventById(eventId: string): WebhookEvent | null {
    for (const event of this.events.values()) {
      if (event.id === eventId) return event;
    }

    return null;
  }
}
