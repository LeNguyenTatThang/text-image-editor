import { describe, expect, it } from "vitest";
import { InMemoryRealtimeProvider } from "@/lib/social-inbox/realtime/in-memory-realtime.provider";
import type { MessageEvent as RealtimeMessageEvent } from "@/lib/social-inbox/realtime/types";
import { makeMessage } from "./social-inbox.fixtures";

function makeEvent(conversationId: string): RealtimeMessageEvent {
  return {
    type: "message.created",
    conversationId,
    message: makeMessage({ conversationId }),
    occurredAt: "2026-12-07T10:00:00.000Z",
  };
}

describe("InMemoryRealtimeProvider", () => {
  it("publishes to inbox and matching conversation subscribers", () => {
    const provider = new InMemoryRealtimeProvider();
    const inboxEvents: RealtimeMessageEvent[] = [];
    const conversationEvents: RealtimeMessageEvent[] = [];

    const unsubscribeInbox = provider.subscribeToInbox((event) => {
      inboxEvents.push(event);
    });
    const unsubscribeConversation = provider.subscribeToConversation(
      "conv-1",
      (event) => {
        conversationEvents.push(event);
      }
    );

    const event = makeEvent("conv-1");
    provider.publish(event);

    expect(inboxEvents).toEqual([event]);
    expect(conversationEvents).toEqual([event]);

    provider.publish(makeEvent("conv-2"));
    expect(inboxEvents).toHaveLength(2);
    expect(conversationEvents).toEqual([event]);

    unsubscribeInbox();
    unsubscribeConversation();

    provider.publish(event);
    expect(inboxEvents).toHaveLength(2);
    expect(conversationEvents).toEqual([event]);
  });

  it("cleans up conversation listeners when unsubscribed", () => {
    const provider = new InMemoryRealtimeProvider();
    const events: RealtimeMessageEvent[] = [];

    const unsubscribe = provider.subscribeToConversation("conv-1", (event) => {
      events.push(event);
    });

    unsubscribe();
    provider.publish(makeEvent("conv-1"));

    expect(events).toHaveLength(0);
  });
});
