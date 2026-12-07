"use client";

import type { Conversation } from "@/types/social-inbox";
import { formatConversationTime } from "@/lib/social-inbox/format";
import ContactAvatar from "./ContactAvatar";
import ProviderBadge from "./ProviderBadge";

interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
  onSelect: () => void;
}

export default function ConversationItem({
  conversation,
  isActive,
  onSelect,
}: ConversationItemProps) {
  const hasUnread = conversation.unreadCount > 0;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={isActive ? "true" : undefined}
      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
        isActive
          ? "bg-[#1677FF]/10 dark:bg-[#00D9FF]/10"
          : "hover:bg-zinc-50 dark:hover:bg-zinc-900/40"
      }`}
    >
      <ContactAvatar name={conversation.contactName} provider={conversation.provider} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-bold">{conversation.contactName}</p>
          <time
            className="shrink-0 text-[10px] font-medium text-zinc-400 dark:text-zinc-500"
            dateTime={conversation.lastMessageAt}
          >
            {formatConversationTime(conversation.lastMessageAt)}
          </time>
        </div>

        <div className="mt-1 flex items-center gap-1.5">
          <ProviderBadge provider={conversation.provider} />
          {hasUnread && (
            <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1677FF] px-1 text-[9px] font-bold text-white dark:bg-[#00D9FF] dark:text-[#020B2D]">
              {conversation.unreadCount}
            </span>
          )}
        </div>

        <p
          className={`mt-1 truncate text-[11px] ${
            hasUnread
              ? "font-semibold text-zinc-700 dark:text-zinc-200"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          {conversation.lastMessage}
        </p>
      </div>
    </button>
  );
}
