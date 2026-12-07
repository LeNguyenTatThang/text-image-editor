import type { Message } from "@/types/social-inbox";

export interface MessageEvent {
  type: "message.created" | "message.updated";
  conversationId: string;
  message: Message;
  occurredAt: string;
}

export type RealtimeListener = (event: MessageEvent) => void;

export interface RealtimeProvider {
  subscribeToConversation(
    conversationId: string,
    callback: RealtimeListener
  ): () => void;
  subscribeToInbox(callback: RealtimeListener): () => void;
}
