"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Conversation } from "@/types/social-inbox";
import { useInboxStore } from "@/store/inbox.store";
import { SendIcon } from "./icons";

interface MessageComposerProps {
  conversation: Conversation;
}

export default function MessageComposer({ conversation }: MessageComposerProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sendingMessage = useInboxStore((state) => state.sendingMessage);
  const setSendingMessage = useInboxStore((state) => state.setSendingMessage);
  const sendDemoMessage = useInboxStore((state) => state.sendDemoMessage);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;

    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 128)}px`;
  }, [value]);

  const handleSend = useCallback(() => {
    const content = value.trim();
    if (!content || sendingMessage) return;

    setSendingMessage(true);
    try {
      const message = sendDemoMessage(conversation.id, content);
      if (message) {
        setValue("");
        toast.info("Chế độ demo: tin nhắn chưa được gửi tới nền tảng.");
      }
    } finally {
      setSendingMessage(false);
    }
  }, [
    conversation.id,
    sendDemoMessage,
    sendingMessage,
    setSendingMessage,
    value,
  ]);

  return (
    <div className="shrink-0 border-t border-zinc-200/70 bg-white px-3 py-2.5 dark:border-zinc-800/70 dark:bg-[#020B2D] sm:px-5">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-3 py-2 focus-within:border-[#1677FF]/50 focus-within:ring-2 focus-within:ring-[#1677FF]/10 dark:border-zinc-800 dark:bg-zinc-900/60 dark:focus-within:border-[#00D9FF]/50 dark:focus-within:ring-[#00D9FF]/10">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                handleSend();
              }
            }}
            placeholder={`Nhắn cho ${conversation.contactName}...`}
            aria-label="Nội dung tin nhắn"
            className="max-h-32 min-h-[24px] flex-1 resize-none bg-transparent py-1 text-[13px] leading-relaxed outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
          />

          <button
            type="button"
            onClick={handleSend}
            disabled={!value.trim() || sendingMessage}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1677FF] text-white shadow-sm transition hover:bg-[#1677FF]/90 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#00D9FF] dark:text-[#020B2D] dark:hover:bg-[#00D9FF]/90"
            aria-label="Gửi tin nhắn"
          >
            <SendIcon className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1.5 text-center text-[10px] text-zinc-400 dark:text-zinc-500">
          Enter để gửi · Shift + Enter để xuống dòng · Chế độ demo, chưa gửi qua
          nền tảng
        </p>
      </div>
    </div>
  );
}
