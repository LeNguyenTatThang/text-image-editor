"use client";

import { useInboxDemo } from "@/hooks/useInboxDemo";
import { useInboxStore } from "@/store/inbox.store";
import ChatWindow from "./ChatWindow";
import ConversationList from "./ConversationList";
import EmptyConversation from "./EmptyConversation";
import InboxSidebar from "./InboxSidebar";

export default function InboxLayout() {
  useInboxDemo();
  const selectedConversationId = useInboxStore(
    (state) => state.selectedConversationId
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F5FAFF] font-sans text-[#020B2D] dark:bg-[#020B2D] dark:text-[#F5FAFF]">
      <InboxSidebar />

      <section
        aria-label="Danh sách hội thoại"
        className={`min-h-0 flex-col border-r border-zinc-200/70 bg-white/70 dark:border-zinc-800/70 dark:bg-[#020B2D]/60 ${
          selectedConversationId
            ? "hidden md:flex md:w-80 md:shrink-0"
            : "flex flex-1 md:w-80 md:flex-none md:shrink-0"
        }`}
      >
        <ConversationList />
      </section>

      <main
        className={`min-h-0 min-w-0 flex-1 ${
          selectedConversationId ? "flex" : "hidden md:flex"
        }`}
      >
        {selectedConversationId ? <ChatWindow /> : <EmptyConversation />}
      </main>
    </div>
  );
}
