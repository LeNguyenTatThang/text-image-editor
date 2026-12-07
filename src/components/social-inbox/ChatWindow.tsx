"use client";

import { PROVIDER_PRESENTATION } from "@/lib/social-inbox/providers";
import { useInboxStore, useSelectedConversation } from "@/store/inbox.store";
import ContactAvatar from "./ContactAvatar";
import MessageComposer from "./MessageComposer";
import MessageList from "./MessageList";
import ProviderBadge from "./ProviderBadge";
import { ChevronLeftIcon } from "./icons";

export default function ChatWindow() {
  const conversation = useSelectedConversation();
  const selectConversation = useInboxStore((state) => state.selectConversation);

  if (!conversation) return null;

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-white dark:bg-[#020B2D]">
      <header className="flex shrink-0 items-center gap-3 border-b border-zinc-200/70 px-3 py-3 dark:border-zinc-800/70 sm:px-5">
        <button
          type="button"
          onClick={() => selectConversation(null)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 md:hidden"
          aria-label="Quay lại danh sách hội thoại"
        >
          <ChevronLeftIcon />
        </button>

        <ContactAvatar
          name={conversation.contactName}
          provider={conversation.provider}
          size="lg"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-bold">
              {conversation.contactName}
            </h2>
            <ProviderBadge
              provider={conversation.provider}
              className="hidden sm:inline-flex"
            />
          </div>
          <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
            {PROVIDER_PRESENTATION[conversation.provider].label}
          </p>
        </div>

        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
          Demo
        </span>
      </header>

      <MessageList
        conversationId={conversation.id}
        contactName={conversation.contactName}
        provider={conversation.provider}
      />

      <MessageComposer key={conversation.id} conversation={conversation} />
    </div>
  );
}
