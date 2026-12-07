import { describe, expect, it } from "vitest";
import { MockChannelAdapter } from "@/lib/social-inbox/channels/adapters/mock.adapter";
import { createInMemorySocialInboxContainer } from "@/lib/social-inbox/container";
import {
  ChannelUnavailableError,
  NotFoundError,
  ProviderSendError,
  ValidationError,
} from "@/lib/social-inbox/errors";
import { makeChannelAccount, makeConversation } from "./social-inbox.fixtures";

const fixedNow = () => new Date("2026-12-07T10:00:00.000Z");

describe("ConversationService", () => {
  it("returns and marks conversations as read", async () => {
    const container = createInMemorySocialInboxContainer({
      conversations: [makeConversation({ unreadCount: 3 })],
    });

    const updated = await container.services.conversations.markRead("conv-1");
    expect(updated.unreadCount).toBe(0);
  });

  it("throws NotFoundError for a missing conversation", async () => {
    const container = createInMemorySocialInboxContainer();

    await expect(
      container.services.conversations.getById("missing")
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("MessageService.sendMessage", () => {
  it("persists pending first and marks sent after adapter success", async () => {
    const account = makeChannelAccount();
    const conversation = makeConversation({
      channelAccountId: account.id,
    });
    const container = createInMemorySocialInboxContainer({
      channelAccounts: [account],
      conversations: [conversation],
      now: fixedNow,
      generateId: () => "msg-1",
    });

    const message = await container.services.messages.sendMessage({
      conversationId: conversation.id,
      content: "Xin chào",
    });

    expect(message).toMatchObject({
      id: "msg-1",
      direction: "outbound",
      status: "sent",
      error: null,
    });
    expect(message.externalMessageId).not.toBeNull();

    const stored = await container.messages.listByConversation(conversation.id);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe("sent");

    const updatedConversation = await container.conversations.findById(
      conversation.id
    );
    expect(updatedConversation?.lastMessage).toBe("Xin chào");
    expect(updatedConversation?.lastMessageAt).toBe(
      "2026-12-07T10:00:00.000Z"
    );
  });

  it("marks the message failed and does not update the conversation on adapter error", async () => {
    const account = makeChannelAccount();
    const conversation = makeConversation({
      channelAccountId: account.id,
    });
    const container = createInMemorySocialInboxContainer({
      channelAccounts: [account],
      conversations: [conversation],
      adapters: [
        new MockChannelAdapter({
          provider: "facebook",
          simulateSendFailure: true,
          now: fixedNow,
        }),
      ],
      now: fixedNow,
      generateId: () => "msg-1",
    });

    await expect(
      container.services.messages.sendMessage({
        conversationId: conversation.id,
        content: "Sẽ lỗi",
      })
    ).rejects.toBeInstanceOf(ProviderSendError);

    const stored = await container.messages.listByConversation(conversation.id);
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe("failed");
    expect(stored[0].error).toContain("simulated provider failure");

    const unchanged = await container.conversations.findById(conversation.id);
    expect(unchanged?.lastMessage).toBe(conversation.lastMessage);
  });

  it("rejects a disconnected channel before persisting a message", async () => {
    const account = makeChannelAccount({ status: "disconnected" });
    const conversation = makeConversation({
      channelAccountId: account.id,
    });
    const container = createInMemorySocialInboxContainer({
      channelAccounts: [account],
      conversations: [conversation],
      now: fixedNow,
    });

    await expect(
      container.services.messages.sendMessage({
        conversationId: conversation.id,
        content: "Không gửi được",
      })
    ).rejects.toBeInstanceOf(ChannelUnavailableError);

    expect(
      await container.messages.listByConversation(conversation.id)
    ).toHaveLength(0);
  });

  it("validates empty content and missing conversations", async () => {
    const account = makeChannelAccount();
    const container = createInMemorySocialInboxContainer({
      channelAccounts: [account],
      conversations: [makeConversation({ channelAccountId: account.id })],
    });

    await expect(
      container.services.messages.sendMessage({
        conversationId: "conv-1",
        content: "   ",
      })
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      container.services.messages.sendMessage({
        conversationId: "missing",
        content: "Hello",
      })
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("wires mock adapters for every supported provider", () => {
    const container = createInMemorySocialInboxContainer();

    expect(container.adapters.has("facebook")).toBe(true);
    expect(container.adapters.has("instagram")).toBe(true);
    expect(container.adapters.has("zalo")).toBe(true);
  });
});
