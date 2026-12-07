"use client";

import { useMemo } from "react";
import Link from "next/link";
import { DEMO_NOTICE } from "@/lib/social-inbox/mock-data";
import { useInboxStore } from "@/store/inbox.store";
import ChannelSelector from "./ChannelSelector";
import ConversationItem from "./ConversationItem";
import { SearchIcon, UsersIcon } from "./icons";

function ConversationSkeleton() {
  return (
    <div className="space-y-1 p-2" aria-hidden="true">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="flex items-start gap-3 rounded-xl px-2 py-3">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-2.5 w-1/3 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800/70" />
            <div className="h-2.5 w-5/6 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ConversationList() {
  const conversations = useInboxStore((state) => state.conversations);
  const selectedConversationId = useInboxStore(
    (state) => state.selectedConversationId
  );
  const selectConversation = useInboxStore((state) => state.selectConversation);
  const searchQuery = useInboxStore((state) => state.searchQuery);
  const setSearchQuery = useInboxStore((state) => state.setSearchQuery);
  const activeProviderFilter = useInboxStore(
    (state) => state.activeProviderFilter
  );
  const isLoadingConversations = useInboxStore(
    (state) => state.isLoadingConversations
  );

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return conversations
      .filter(
        (conversation) =>
          activeProviderFilter === "all" ||
          conversation.provider === activeProviderFilter
      )
      .filter(
        (conversation) =>
          !query ||
          conversation.contactName.toLowerCase().includes(query) ||
          conversation.lastMessage.toLowerCase().includes(query)
      )
      .sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() -
          new Date(a.lastMessageAt).getTime()
      );
  }, [conversations, activeProviderFilter, searchQuery]);

  const totalUnread = conversations.reduce(
    (sum, conversation) => sum + conversation.unreadCount,
    0
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="shrink-0 border-b border-zinc-200/70 px-4 pb-3 pt-4 dark:border-zinc-800/70">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-base font-bold">Hộp thư</h1>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Tin nhắn từ các kênh đã kết nối
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {totalUnread > 0 && (
              <span className="rounded-full bg-[#1677FF]/10 px-2 py-0.5 text-[10px] font-bold text-[#1677FF] dark:bg-[#00D9FF]/10 dark:text-[#00D9FF]">
                {totalUnread} mới
              </span>
            )}

            <Link
              href="/inbox/accounts"
              title="Tài khoản kênh"
              aria-label="Tài khoản kênh"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white md:hidden"
            >
              <UsersIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 focus-within:border-[#1677FF]/50 dark:border-zinc-800 dark:bg-zinc-900/60 dark:focus-within:border-[#00D9FF]/50">
          <SearchIcon className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Tìm hội thoại..."
            aria-label="Tìm hội thoại"
            className="w-full min-w-0 bg-transparent text-xs outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
          />
        </div>

        <ChannelSelector />

        <p className="mt-2 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
          {DEMO_NOTICE}
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoadingConversations ? (
          <ConversationSkeleton />
        ) : filteredConversations.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <SearchIcon className="h-6 w-6 text-zinc-300 dark:text-zinc-600" />
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Không tìm thấy hội thoại
            </p>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
              Thử từ khoá khác hoặc bộ lọc khác.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
            {filteredConversations.map((conversation) => (
              <li key={conversation.id}>
                <ConversationItem
                  conversation={conversation}
                  isActive={conversation.id === selectedConversationId}
                  onSelect={() => selectConversation(conversation.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
