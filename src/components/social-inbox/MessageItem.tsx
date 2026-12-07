import type { ChannelProvider, Message } from "@/types/social-inbox";
import { formatMessageTime } from "@/lib/social-inbox/format";
import ContactAvatar from "./ContactAvatar";
import {
  AlertIcon,
  CheckIcon,
  ChecksIcon,
  ClockIcon,
  FileIcon,
  ImageIcon,
} from "./icons";

const STATUS_LABELS: Record<Message["status"], string> = {
  pending: "Chưa gửi",
  sent: "Đã gửi",
  delivered: "Đã nhận",
  read: "Đã xem",
  failed: "Lỗi",
};

function StatusIcon({ status }: { status: Message["status"] }) {
  if (status === "pending") return <ClockIcon className="h-3 w-3" />;
  if (status === "failed") {
    return <AlertIcon className="h-3 w-3 text-red-500" />;
  }
  if (status === "sent") return <CheckIcon className="h-3 w-3" />;

  return (
    <ChecksIcon
      className={`h-3 w-3 ${status === "read" ? "text-[#00D9FF]" : ""}`}
    />
  );
}

function MediaPlaceholder({
  type,
  label,
}: {
  type: Message["messageType"];
  label: string;
}) {
  const Icon = type === "image" ? ImageIcon : FileIcon;

  return (
    <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs ring-1 ring-zinc-200/70 dark:bg-zinc-900 dark:ring-zinc-800">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1677FF]/10 text-[#1677FF] dark:bg-[#00D9FF]/10 dark:text-[#00D9FF]">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-zinc-700 dark:text-zinc-200">
          {label}
        </p>
        <p className="text-[10px] text-zinc-400 dark:text-zinc-500">
          Nội dung đính kèm (demo)
        </p>
      </div>
    </div>
  );
}

interface MessageItemProps {
  message: Message;
  contactName: string;
  provider: ChannelProvider;
}

export default function MessageItem({
  message,
  contactName,
  provider,
}: MessageItemProps) {
  const isOutbound = message.direction === "outbound";

  return (
    <div
      className={`flex items-end gap-2 ${
        isOutbound ? "justify-end" : "justify-start"
      }`}
    >
      {!isOutbound && (
        <ContactAvatar name={contactName} provider={provider} size="sm" />
      )}

      <div
        className={`flex max-w-[78%] flex-col sm:max-w-[70%] ${
          isOutbound ? "items-end" : "items-start"
        }`}
      >
        {message.messageType !== "text" && (
          <div className="mb-1 w-full">
            <MediaPlaceholder
              type={message.messageType}
              label={message.content}
            />
          </div>
        )}

        {message.messageType === "text" && (
          <div
            className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed ${
              isOutbound
                ? "rounded-br-md bg-[#1677FF] text-white dark:bg-[#00D9FF] dark:text-[#020B2D]"
                : "rounded-bl-md bg-white text-zinc-800 ring-1 ring-zinc-200/70 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-800"
            }`}
          >
            {message.content}
          </div>
        )}

        <div
          className={`mt-1 flex items-center gap-1 text-[10px] text-zinc-400 dark:text-zinc-500 ${
            isOutbound ? "flex-row-reverse" : ""
          }`}
        >
          <time dateTime={message.createdAt}>
            {formatMessageTime(message.createdAt)}
          </time>

          {isOutbound && (
            <span
              className="flex items-center gap-0.5"
              title={message.error ?? STATUS_LABELS[message.status]}
            >
              <StatusIcon status={message.status} />
              <span>
                {message.status === "pending" && message.error
                  ? "demo"
                  : STATUS_LABELS[message.status]}
              </span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
