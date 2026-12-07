import { create } from "zustand";
import type { Conversation, Message, ProviderFilter } from "@/types/social-inbox";

interface InboxState {
  conversations: Conversation[];
  selectedConversationId: string | null;
  messages: Record<string, Message[]>;
  isLoadingConversations: boolean;
  isLoadingMessages: boolean;
  sendingMessage: boolean;
  searchQuery: string;
  activeProviderFilter: ProviderFilter;
}

interface InboxActions {
  setConversations: (conversations: Conversation[]) => void;
  selectConversation: (conversationId: string | null) => void;
  setMessages: (conversationId: string, messages: Message[]) => void;
  appendMessage: (message: Message) => void;
  sendDemoMessage: (conversationId: string, content: string) => Message | null;
  setLoadingConversations: (value: boolean) => void;
  setLoadingMessages: (value: boolean) => void;
  setSendingMessage: (value: boolean) => void;
  setSearchQuery: (value: string) => void;
  setActiveProviderFilter: (filter: ProviderFilter) => void;
  resetInbox: () => void;
}

type InboxStore = InboxState & InboxActions;

const initialState: InboxState = {
  conversations: [],
  selectedConversationId: null,
  messages: {},
  isLoadingConversations: false,
  isLoadingMessages: false,
  sendingMessage: false,
  searchQuery: "",
  activeProviderFilter: "all",
};

let demoMessageCounter = 0;

export const useInboxStore = create<InboxStore>((set, get) => ({
  ...initialState,

  setConversations: (conversations) => set({ conversations }),

  selectConversation: (conversationId) =>
    set((state) => ({
      selectedConversationId: conversationId,
      conversations: conversationId
        ? state.conversations.map((conversation) =>
            conversation.id === conversationId
              ? { ...conversation, unreadCount: 0 }
              : conversation
          )
        : state.conversations,
    })),

  setMessages: (conversationId, messages) =>
    set((state) => ({
      messages: { ...state.messages, [conversationId]: messages },
    })),

  appendMessage: (message) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [message.conversationId]: [
          ...(state.messages[message.conversationId] ?? []),
          message,
        ],
      },
    })),

  sendDemoMessage: (conversationId, content) => {
    const trimmed = content.trim();
    if (!trimmed) return null;

    const conversation = get().conversations.find(
      (item) => item.id === conversationId
    );
    if (!conversation) return null;

    const createdAt = new Date().toISOString();
    const message: Message = {
      id: `demo-out-${Date.now()}-${++demoMessageCounter}`,
      conversationId,
      provider: conversation.provider,
      externalMessageId: null,
      direction: "outbound",
      messageType: "text",
      content: trimmed,
      mediaUrl: null,
      status: "pending",
      error: "Chế độ demo: tin nhắn chưa được gửi tới nền tảng.",
      createdAt,
    };

    set((state) => ({
      messages: {
        ...state.messages,
        [conversationId]: [...(state.messages[conversationId] ?? []), message],
      },
      conversations: state.conversations.map((item) =>
        item.id === conversationId
          ? {
              ...item,
              lastMessage: trimmed,
              lastMessageAt: createdAt,
              updatedAt: createdAt,
            }
          : item
      ),
    }));

    return message;
  },

  setLoadingConversations: (value) => set({ isLoadingConversations: value }),
  setLoadingMessages: (value) => set({ isLoadingMessages: value }),
  setSendingMessage: (value) => set({ sendingMessage: value }),
  setSearchQuery: (value) => set({ searchQuery: value }),
  setActiveProviderFilter: (filter) => set({ activeProviderFilter: filter }),

  resetInbox: () => set({ ...initialState, messages: {} }),
}));

const EMPTY_MESSAGES: Message[] = [];

export const useSelectedConversation = () =>
  useInboxStore(
    (state) =>
      state.conversations.find(
        (conversation) => conversation.id === state.selectedConversationId
      ) ?? null
  );

export const useConversationMessages = (conversationId: string | null) =>
  useInboxStore((state) =>
    conversationId ? state.messages[conversationId] ?? EMPTY_MESSAGES : EMPTY_MESSAGES
  );
