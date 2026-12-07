import { MessageIcon } from "./icons";

export default function EmptyConversation() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1677FF]/10 text-[#1677FF] dark:bg-[#00D9FF]/10 dark:text-[#00D9FF]">
        <MessageIcon className="h-7 w-7" />
      </div>

      <div>
        <p className="text-sm font-bold">Chọn một hội thoại</p>
        <p className="mx-auto mt-1 max-w-xs text-xs text-zinc-500 dark:text-zinc-400">
          Chọn hội thoại ở cột bên trái để xem lịch sử tin nhắn và trả lời.
        </p>
      </div>

      <p className="rounded-full bg-amber-500/10 px-3 py-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
        Chế độ demo · dữ liệu mẫu
      </p>
    </div>
  );
}
