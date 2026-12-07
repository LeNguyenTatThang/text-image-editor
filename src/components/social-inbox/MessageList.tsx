"use client";

import { useEffect, useMemo, useRef } from "react";
import type { ChannelProvider } from "@/types/social-inbox";
import { formatDayDivider } from "@/lib/social-inbox/format";
import { useConversationMessages } from "@/store/inbox.store";
import MessageItem from "./MessageItem";

interface MessageListProps {
  conversationId: string;
  contactName: string;
  provider: ChannelProvider;
}

export default function MessageList({
  conversationId,
  contactName,
  provider,
}: MessageListProps) {
  const messages = useConversationMessages(conversationId);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [conversationId, messages.length]);

  const groupedMessages = useMemo(
    () =>
      messages.map((message, index) => {
        const previous = messages[index - 1];
        const showDivider =
          !previous ||
          formatDayDivider(previous.createdAt) !==
            formatDayDivider(message.createdAt);

        return {
          message,
          showDivider,
          dividerLabel: showDivider ? formatDayDivider(message.createdAt) : "",
        };
      }),
    [messages]
  );

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-zinc-50/60 px-3 py-4 dark:bg-[#020B2D] sm:px-6">
      {messages.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Chưa có tin nhắn
          </p>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
            Hội thoại này chưa có nội dung.
          </p>
        </div>
      ) : (
        <div className="mx-auto flex max-w-3xl flex-col gap-1">
          {groupedMessages.map(({ message, showDivider, dividerLabel }) => (
            <div key={message.id}>
              {showDivider && (
                <div className="my-2 flex items-center justify-center">
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-zinc-400 shadow-sm ring-1 ring-zinc-200/60 dark:bg-zinc-900 dark:text-zinc-500 dark:ring-zinc-800">
                    {dividerLabel}
                  </span>
                </div>
              )}
              <MessageItem
                message={message}
                contactName={contactName}
                provider={provider}
              />
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
}
