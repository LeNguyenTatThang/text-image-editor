import { describe, expect, it } from "vitest";
import { MockChannelAdapter } from "@/lib/social-inbox/channels/adapters/mock.adapter";
import type { ChannelAdapter } from "@/lib/social-inbox/channels/types";
import { createInMemorySocialInboxContainer } from "@/lib/social-inbox/container";
import { ValidationError } from "@/lib/social-inbox/errors";
import type {
  ChannelAccount,
  Conversation,
  Message,
} from "@/types/social-inbox";
import {
  makeChannelAccount,
  makeConversation,
  makeMessage,
} from "./social-inbox.fixtures";

const fixedNow = () => new Date("2026-12-07T10:00:00.000Z");
const validHeaders = { "x-demo-signature": "secret" };

interface WebhookContainerOptions {
  accounts?: ChannelAccount[];
  conversations?: Conversation[];
  messages?: Message[];
  adapters?: ChannelAdapter[];
}

function createWebhookContainer(options: WebhookContainerOptions = {}) {
  let generated = 0;

  return createInMemorySocialInboxContainer({
    channelAccounts: options.accounts ?? [makeChannelAccount()],
    conversations: options.conversations,
    messages: options.messages,
    adapters:
      options.adapters ??
      [
        new MockChannelAdapter({
          provider: "facebook",
          webhookSecret: "secret",
          now: fixedNow,
        }),
      ],
    now: fixedNow,
    generateId: () => `test-${++generated}`,
  });
}

function makeInboundPayload(overrides: Record<string, unknown> = {}) {
  return {
    eventId: "event-1",
    accountId: "page-1",
    conversationId: "ext-conv-1",
    contactId: "contact-ext-1",
    contactName: "Nguyễn Văn A",
    messageId: "ext-msg-1",
    text: "Xin chào",
    createdAt: "2026-12-07T09:00:00.000Z",
    ...overrides,
  };
}

describe("WebhookIngestionService", () => {
  it("ingests an inbound message into a conversation and message", async () => {
    const container = createWebhookContainer();

    const result = await container.services.webhooks.ingest({
      provider: "facebook",
      headers: validHeaders,
      rawBody: JSON.stringify(makeInboundPayload()),
    });

    expect(result).toMatchObject({
      processed: 1,
      duplicates: 0,
      failed: 0,
    });

    const conversations = await container.conversations.list();
    expect(conversations).toHaveLength(1);
    expect(conversations[0]).toMatchObject({
      channelAccountId: "acc-1",
      provider: "facebook",
      externalConversationId: "ext-conv-1",
      contactName: "Nguyễn Văn A",
      lastMessage: "Xin chào",
      unreadCount: 1,
    });

    const messages = await container.messages.listByConversation(
      conversations[0].id
    );
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      externalMessageId: "ext-msg-1",
      direction: "inbound",
      messageType: "text",
      content: "Xin chào",
      status: "read",
    });

    const event = await container.webhookEvents.findByExternalId(
      "facebook",
      "event-1"
    );
    expect(event?.status).toBe("processed");
    expect(event?.error).toBeNull();
    expect(event?.processedAt).not.toBeNull();
  });

  it("is idempotent for duplicate webhook events", async () => {
    const container = createWebhookContainer();
    const rawBody = JSON.stringify(makeInboundPayload());

    const first = await container.services.webhooks.ingest({
      provider: "facebook",
      headers: validHeaders,
      rawBody,
    });
    const second = await container.services.webhooks.ingest({
      provider: "facebook",
      headers: validHeaders,
      rawBody,
    });

    expect(first.processed).toBe(1);
    expect(second).toMatchObject({
      processed: 0,
      duplicates: 1,
      failed: 0,
    });

    const conversations = await container.conversations.list();
    expect(conversations).toHaveLength(1);
    expect(conversations[0].unreadCount).toBe(1);

    const messages = await container.messages.listByConversation(
      conversations[0].id
    );
    expect(messages).toHaveLength(1);
  });

  it("resolves an account from an explicit channelAccountId", async () => {
    const container = createWebhookContainer();

    const result = await container.services.webhooks.ingest({
      provider: "facebook",
      channelAccountId: "acc-1",
      headers: validHeaders,
      rawBody: JSON.stringify(makeInboundPayload({ accountId: undefined })),
    });

    expect(result.processed).toBe(1);
    expect(await container.conversations.list()).toHaveLength(1);
  });

  it("records a failed event when the account cannot be resolved", async () => {
    const container = createWebhookContainer();

    const result = await container.services.webhooks.ingest({
      provider: "facebook",
      channelAccountId: "missing",
      headers: validHeaders,
      rawBody: JSON.stringify(makeInboundPayload()),
    });

    expect(result.failed).toBe(1);
    expect(result.events[0]).toMatchObject({
      status: "failed",
      duplicate: false,
    });
    expect(result.events[0].error).toBeTruthy();

    const event = await container.webhookEvents.findByExternalId(
      "facebook",
      "event-1"
    );
    expect(event?.status).toBe("failed");
    expect(event?.error).toBeTruthy();
    expect(await container.conversations.list()).toHaveLength(0);
  });

  it("rejects invalid signatures without storing an event", async () => {
    const container = createWebhookContainer();

    await expect(
      container.services.webhooks.ingest({
        provider: "facebook",
        headers: { "x-demo-signature": "wrong" },
        rawBody: JSON.stringify(makeInboundPayload()),
      })
    ).rejects.toBeInstanceOf(ValidationError);

    expect(
      await container.webhookEvents.findByExternalId("facebook", "event-1")
    ).toBeNull();
  });

  it("applies message status updates", async () => {
    const statusAdapter: ChannelAdapter = {
      provider: "facebook",
      canSendMessage: () => true,
      sendMessage: async () => {
        throw new Error("sendMessage should not be called");
      },
      verifyWebhook: async () => true,
      parseWebhook: async () => [
        {
          provider: "facebook",
          externalEventId: "status-event-1",
          kind: "message_status",
          occurredAt: "2026-12-07T10:00:00.000Z",
          statusUpdate: {
            externalMessageId: "ext-out-1",
            status: "delivered",
          },
          raw: { type: "message_status" },
        },
      ],
    };

    const container = createWebhookContainer({
      adapters: [statusAdapter],
      conversations: [makeConversation({ id: "conv-1" })],
      messages: [
        makeMessage({
          id: "msg-1",
          externalMessageId: "ext-out-1",
          direction: "outbound",
          status: "sent",
        }),
      ],
    });

    const result = await container.services.webhooks.ingest({
      provider: "facebook",
      headers: {},
      rawBody: "{}",
    });

    expect(result.processed).toBe(1);
    expect((await container.messages.findById("msg-1"))?.status).toBe(
      "delivered"
    );

    const event = await container.webhookEvents.findByExternalId(
      "facebook",
      "status-event-1"
    );
    expect(event?.status).toBe("processed");
  });
});
