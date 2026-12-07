import { describe, expect, it } from "vitest";
import { MockChannelAdapter } from "@/lib/social-inbox/channels/adapters/mock.adapter";
import { ChannelAdapterRegistry } from "@/lib/social-inbox/channels/registry";
import {
  AdapterNotConfiguredError,
  ProviderSendError,
  ValidationError,
} from "@/lib/social-inbox/errors";
import { makeChannelAccount } from "./social-inbox.fixtures";

const fixedNow = () => new Date("2026-12-07T10:00:00.000Z");

function createAdapter(
  overrides: Partial<ConstructorParameters<typeof MockChannelAdapter>[0]> = {}
) {
  return new MockChannelAdapter({
    provider: "instagram",
    webhookSecret: "secret",
    now: fixedNow,
    generateId: () => "external-msg-1",
    ...overrides,
  });
}

describe("ChannelAdapterRegistry", () => {
  it("throws when an adapter is missing", () => {
    const registry = new ChannelAdapterRegistry();

    expect(() => registry.get("zalo")).toThrow(AdapterNotConfiguredError);
    expect(registry.has("zalo")).toBe(false);
  });

  it("registers, returns and lists adapters", () => {
    const registry = new ChannelAdapterRegistry();
    const adapter = createAdapter();

    registry.register(adapter);

    expect(registry.has("instagram")).toBe(true);
    expect(registry.get("instagram")).toBe(adapter);
    expect(registry.list()).toEqual([adapter]);
  });
});

describe("MockChannelAdapter", () => {
  it("returns a provider-confirmed send result", async () => {
    const adapter = createAdapter();

    const result = await adapter.sendMessage({
      channelAccount: makeChannelAccount({ provider: "instagram" }),
      externalConversationId: "conversation-ext",
      externalRecipientId: "recipient-ext",
      content: "Xin chào",
      messageType: "text",
    });

    expect(result).toEqual({
      externalMessageId: "external-msg-1",
      status: "sent",
      sentAt: "2026-12-07T10:00:00.000Z",
    });
  });

  it("rejects empty content and simulated provider failures", async () => {
    const input = {
      channelAccount: makeChannelAccount({ provider: "instagram" }),
      externalConversationId: "conversation-ext",
      externalRecipientId: "recipient-ext",
      content: " ",
      messageType: "text" as const,
    };

    await expect(createAdapter().sendMessage(input)).rejects.toBeInstanceOf(
      ValidationError
    );
    await expect(
      createAdapter({ simulateSendFailure: true }).sendMessage({
        ...input,
        content: "Hello",
      })
    ).rejects.toBeInstanceOf(ProviderSendError);
  });

  it("verifies and parses demo webhook payloads", async () => {
    const adapter = createAdapter();

    await expect(
      adapter.verifyWebhook({
        headers: { "x-demo-signature": "secret" },
        rawBody: "",
      })
    ).resolves.toBe(true);
    await expect(
      adapter.verifyWebhook({
        headers: { "x-demo-signature": "wrong" },
        rawBody: "",
      })
    ).resolves.toBe(false);

    const events = await adapter.parseWebhook({
      headers: { "x-demo-signature": "secret" },
      rawBody: JSON.stringify({
        eventId: "event-1",
        conversationId: "conversation-ext",
        contactId: "contact-ext",
        contactName: "Lan",
        messageId: "message-ext",
        text: "Chào shop",
        createdAt: "2026-12-07T09:00:00.000Z",
      }),
    });

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      provider: "instagram",
      externalEventId: "event-1",
      kind: "inbound_message",
      occurredAt: "2026-12-07T09:00:00.000Z",
    });
    expect(events[0].inboundMessage).toMatchObject({
      externalConversationId: "conversation-ext",
      externalContactId: "contact-ext",
      contactName: "Lan",
      externalMessageId: "message-ext",
      content: "Chào shop",
      messageType: "text",
    });
  });

  it("rejects invalid signatures and malformed webhook payloads", async () => {
    const adapter = createAdapter();

    await expect(
      adapter.parseWebhook({
        headers: {},
        rawBody: "{}",
      })
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      adapter.parseWebhook({
        headers: { "x-demo-signature": "secret" },
        rawBody: "{}",
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
