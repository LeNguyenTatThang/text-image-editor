"use client";

import { useEffect } from "react";
import { useInboxStore } from "@/store/inbox.store";
import { MOCK_CONVERSATIONS, MOCK_MESSAGES } from "@/lib/social-inbox/mock-data";

let demoSeeded = false;

export function useInboxDemo() {
  useEffect(() => {
    const state = useInboxStore.getState();
    if (demoSeeded || state.conversations.length > 0) return;

    demoSeeded = true;
    state.setConversations(MOCK_CONVERSATIONS);

    for (const [conversationId, messages] of Object.entries(MOCK_MESSAGES)) {
      state.setMessages(conversationId, messages);
    }
  }, []);
}
