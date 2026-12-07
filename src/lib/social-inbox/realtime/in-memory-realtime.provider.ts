import type {
  MessageEvent,
  RealtimeListener,
  RealtimeProvider,
} from "./types";

/**
 * Test/demo implementation. It performs no polling and starts no timers.
 * Polling or Supabase Realtime can replace it behind the same interface.
 */
export class InMemoryRealtimeProvider implements RealtimeProvider {
  private readonly inboxListeners = new Set<RealtimeListener>();
  private readonly conversationListeners = new Map<
    string,
    Set<RealtimeListener>
  >();

  subscribeToInbox(callback: RealtimeListener): () => void {
    this.inboxListeners.add(callback);
    return () => {
      this.inboxListeners.delete(callback);
    };
  }

  subscribeToConversation(
    conversationId: string,
    callback: RealtimeListener
  ): () => void {
    const listeners =
      this.conversationListeners.get(conversationId) ??
      new Set<RealtimeListener>();

    listeners.add(callback);
    this.conversationListeners.set(conversationId, listeners);

    return () => {
      const current = this.conversationListeners.get(conversationId);
      if (!current) return;

      current.delete(callback);
      if (current.size === 0) {
        this.conversationListeners.delete(conversationId);
      }
    };
  }

  publish(event: MessageEvent): void {
    for (const listener of this.inboxListeners) {
      listener(event);
    }

    const listeners = this.conversationListeners.get(event.conversationId);
    if (!listeners) return;

    for (const listener of listeners) {
      listener(event);
    }
  }
}
