import { beforeEach, describe, expect, it } from "vitest";
import { useInboxStore } from "@/store/inbox.store";
import type { Conversation, Message } from "@/types/social-inbox";

const conversation: Conversation = {
  id: "conv-1",
  channelAccountId: "acc-1",
  provider: "facebook",
  externalConversationId: "ext-conv-1",
  externalContactId: "ext-contact-1",
  contactName: "Nguyễn Văn A",
  contactAvatar: null,
  lastMessage: "Xin chào",
  lastMessageAt: "2026-12-07T09:00:00+07:00",
  unreadCount: 2,
  createdAt: "2026-12-07T08:00:00+07:00",
  updatedAt: "2026-12-07T09:00:00+07:00",
};

const otherConversation: Conversation = {
  ...conversation,
  id: "conv-2",
  provider: "instagram",
  contactName: "Trần Thị B",
  unreadCount: 1,
};

function makeMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: "msg-1",
    conversationId: "conv-1",
    provider: "facebook",
    externalMessageId: "ext-msg-1",
    direction: "inbound",
    messageType: "text",
    content: "Hello",
    mediaUrl: null,
    status: "read",
    error: null,
    createdAt: "2026-12-07T09:00:00+07:00",
    ...overrides,
  };
}

beforeEach(() => {
  useInboxStore.getState().resetInbox();
});

describe("Inbox store", () => {
  it("starts empty", () => {
    const state = useInboxStore.getState();
    expect(state.conversations).toHaveLength(0);
    expect(state.selectedConversationId).toBeNull();
    expect(state.messages).toEqual({});
    expect(state.activeProviderFilter).toBe("all");
  });

  it("stores conversations and searches by provider filter", () => {
    useInboxStore
      .getState()
      .setConversations([conversation, otherConversation]);

    useInboxStore.getState().setActiveProviderFilter("instagram");
    useInboxStore.getState().setSearchQuery("Trần");

    const state = useInboxStore.getState();
    expect(state.conversations).toHaveLength(2);
    expect(state.activeProviderFilter).toBe("instagram");
    expect(state.searchQuery).toBe("Trần");
  });

  it("selects a conversation and clears its unread count", () => {
    useInboxStore
      .getState()
      .setConversations([conversation, otherConversation]);

    useInboxStore.getState().selectConversation("conv-1");

    const state = useInboxStore.getState();
    expect(state.selectedConversationId).toBe("conv-1");
    expect(state.conversations[0].unreadCount).toBe(0);
    expect(state.conversations[1].unreadCount).toBe(1);
  });

  it("stores and appends messages per conversation", () => {
    useInboxStore
      .getState()
      .setConversations([conversation, otherConversation]);
    useInboxStore.getState().setMessages("conv-1", [makeMessage()]);
    useInboxStore.getState().appendMessage(
      makeMessage({ id: "msg-2", content: "Second" })
    );

    const state = useInboxStore.getState();
    expect(state.messages["conv-1"]).toHaveLength(2);
    expect(state.messages["conv-1"][1].content).toBe("Second");
    expect(state.messages["conv-2"]).toBeUndefined();
  });

  it("appends a demo outbound message as pending and updates the conversation", () => {
    useInboxStore.getState().setConversations([conversation]);

    const message = useInboxStore
      .getState()
      .sendDemoMessage("conv-1", "  Tin nhắn demo  ");

    expect(message).not.toBeNull();
    expect(message?.direction).toBe("outbound");
    expect(message?.status).toBe("pending");
    expect(message?.content).toBe("Tin nhắn demo");
    expect(message?.externalMessageId).toBeNull();

    const state = useInboxStore.getState();
    expect(state.messages["conv-1"]).toHaveLength(1);
    expect(state.conversations[0].lastMessage).toBe("Tin nhắn demo");
    expect(state.conversations[0].unreadCount).toBe(2);
  });

  it("ignores empty content and unknown conversations", () => {
    useInboxStore.getState().setConversations([conversation]);

    expect(useInboxStore.getState().sendDemoMessage("conv-1", "   ")).toBeNull();
    expect(useInboxStore.getState().sendDemoMessage("missing", "Hi")).toBeNull();
    expect(useInboxStore.getState().messages).toEqual({});
  });

  it("resets all inbox state", () => {
    useInboxStore.getState().setConversations([conversation]);
    useInboxStore.getState().setMessages("conv-1", [makeMessage()]);
    useInboxStore.getState().selectConversation("conv-1");
    useInboxStore.getState().setSearchQuery("abc");
    useInboxStore.getState().setActiveProviderFilter("zalo");
    useInboxStore.getState().setLoadingConversations(true);
    useInboxStore.getState().setSendingMessage(true);

    useInboxStore.getState().resetInbox();

    const state = useInboxStore.getState();
    expect(state.conversations).toHaveLength(0);
    expect(state.messages).toEqual({});
    expect(state.selectedConversationId).toBeNull();
    expect(state.searchQuery).toBe("");
    expect(state.activeProviderFilter).toBe("all");
    expect(state.isLoadingConversations).toBe(false);
    expect(state.sendingMessage).toBe(false);
  });
});
