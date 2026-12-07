import { describe, expect, it } from "vitest";
import { InMemoryChannelAccountRepository } from "@/lib/social-inbox/repositories/in-memory/in-memory-channel-account.repository";
import { InMemoryConversationRepository } from "@/lib/social-inbox/repositories/in-memory/in-memory-conversation.repository";
import { InMemoryMessageRepository } from "@/lib/social-inbox/repositories/in-memory/in-memory-message.repository";
import { InMemoryWebhookEventRepository } from "@/lib/social-inbox/repositories/in-memory/in-memory-webhook-event.repository";
import type { WebhookEvent } from "@/types/social-inbox";
import {
  makeChannelAccount,
  makeConversation,
  makeMessage,
} from "./social-inbox.fixtures";

describe("InMemoryConversationRepository", () => {
  it("saves and finds conversations by id and external id", async () => {
    const repository = new InMemoryConversationRepository();
    const conversation = makeConversation();

    await repository.save(conversation);

    expect(await repository.findById(conversation.id)).toEqual(conversation);
    expect(
      await repository.findByExternalId(
        conversation.channelAccountId,
        conversation.externalConversationId
      )
    ).toEqual(conversation);
    expect(await repository.findByExternalId("other", "missing")).toBeNull();
  });

  it("filters by provider and search, then sorts by newest message", async () => {
    const repository = new InMemoryConversationRepository([
      makeConversation({
        id: "conv-old",
        contactName: "Trần Thị B",
        lastMessage: "Tin cũ",
        lastMessageAt: "2026-12-06T09:00:00.000Z",
      }),
      makeConversation({
        id: "conv-new",
        provider: "instagram",
        contactName: "Lê Thu Hà",
        lastMessage: "Tin mới",
        lastMessageAt: "2026-12-07T09:00:00.000Z",
      }),
    ]);

    const byProvider = await repository.list({ provider: "instagram" });
    expect(byProvider.map((item) => item.id)).toEqual(["conv-new"]);

    const bySearch = await repository.list({ search: "trần" });
    expect(bySearch.map((item) => item.id)).toEqual(["conv-old"]);

    const all = await repository.list();
    expect(all.map((item) => item.id)).toEqual(["conv-new", "conv-old"]);
  });

  it("updates last message, unread count and mark read", async () => {
    const repository = new InMemoryConversationRepository([
      makeConversation({ unreadCount: 1 }),
    ]);

    const updated = await repository.updateLastMessage({
      conversationId: "conv-1",
      lastMessage: "Tin mới nhất",
      lastMessageAt: "2026-12-07T10:00:00.000Z",
      incrementUnread: true,
    });

    expect(updated?.lastMessage).toBe("Tin mới nhất");
    expect(updated?.unreadCount).toBe(2);

    await repository.markRead("conv-1");
    expect((await repository.findById("conv-1"))?.unreadCount).toBe(0);

    expect(
      await repository.updateLastMessage({
        conversationId: "missing",
        lastMessage: "x",
        lastMessageAt: "2026-12-07T10:00:00.000Z",
      })
    ).toBeNull();
  });
});

describe("InMemoryMessageRepository", () => {
  it("saves, finds by external id and lists chronologically", async () => {
    const repository = new InMemoryMessageRepository([
      makeMessage({
        id: "msg-late",
        createdAt: "2026-12-07T10:00:00.000Z",
      }),
      makeMessage({
        id: "msg-early",
        externalMessageId: "ext-early",
        createdAt: "2026-12-07T09:00:00.000Z",
      }),
    ]);

    const messages = await repository.listByConversation("conv-1");
    expect(messages.map((message) => message.id)).toEqual([
      "msg-early",
      "msg-late",
    ]);

    expect(
      await repository.findByExternalId("conv-1", "ext-early")
    )?.toMatchObject({ id: "msg-early" });
  });

  it("limits results and updates status", async () => {
    const repository = new InMemoryMessageRepository([
      makeMessage({ id: "msg-1" }),
      makeMessage({
        id: "msg-2",
        createdAt: "2026-12-07T10:00:00.000Z",
      }),
      makeMessage({
        id: "msg-3",
        createdAt: "2026-12-07T11:00:00.000Z",
      }),
    ]);

    const limited = await repository.listByConversation("conv-1", { limit: 2 });
    expect(limited.map((message) => message.id)).toEqual(["msg-2", "msg-3"]);

    const updated = await repository.updateStatus("msg-1", "failed", "boom");
    expect(updated).toMatchObject({ status: "failed", error: "boom" });
    expect(
      await repository.updateStatus("missing", "sent")
    ).toBeNull();

    await repository.deleteByConversation("conv-1");
    expect(await repository.listByConversation("conv-1")).toHaveLength(0);
  });
});

describe("InMemoryChannelAccountRepository", () => {
  it("saves, finds and updates account status", async () => {
    const repository = new InMemoryChannelAccountRepository();
    const account = makeChannelAccount();

    await repository.save(account);
    expect(await repository.findById(account.id)).toEqual(account);
    expect(
      await repository.findByProviderAccount("facebook", account.externalAccountId)
    ).toEqual(account);

    const updated = await repository.updateStatus(account.id, "error");
    expect(updated?.status).toBe("error");

    expect(await repository.list()).toHaveLength(1);
  });
});

describe("InMemoryWebhookEventRepository", () => {
  const event: WebhookEvent = {
    id: "evt-1",
    provider: "facebook",
    externalEventId: "external-event-1",
    status: "received",
    payload: { demo: true },
    error: null,
    receivedAt: "2026-12-07T09:00:00.000Z",
    processedAt: null,
  };

  it("tracks processed events for idempotency", async () => {
    const repository = new InMemoryWebhookEventRepository();

    await repository.save(event);
    expect(
      await repository.hasProcessed("facebook", "external-event-1")
    ).toBe(false);

    await repository.markProcessed("evt-1");
    expect(
      await repository.hasProcessed("facebook", "external-event-1")
    ).toBe(true);
    expect(
      (await repository.findByExternalId("facebook", "external-event-1"))?.status
    ).toBe("processed");
  });

  it("marks events as failed", async () => {
    const repository = new InMemoryWebhookEventRepository([event]);

    await repository.markFailed("evt-1", "processing error");

    const stored = await repository.findByExternalId(
      "facebook",
      "external-event-1"
    );
    expect(stored?.status).toBe("failed");
    expect(stored?.error).toBe("processing error");
    expect(
      await repository.hasProcessed("facebook", "external-event-1")
    ).toBe(false);
  });
});
