import type { ChannelAccountStatus } from "@/types/social-inbox";

interface AccountStatusPresentation {
  label: string;
  badgeClass: string;
  dotClass: string;
}

export const ACCOUNT_STATUS_PRESENTATION: Record<
  ChannelAccountStatus,
  AccountStatusPresentation
> = {
  connected: {
    label: "Đã kết nối",
    badgeClass:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    dotClass: "bg-emerald-500",
  },
  disconnected: {
    label: "Chưa kết nối",
    badgeClass:
      "bg-zinc-500/10 text-zinc-600 dark:bg-zinc-500/15 dark:text-zinc-300",
    dotClass: "bg-zinc-400",
  },
  error: {
    label: "Lỗi kết nối",
    badgeClass:
      "bg-red-500/10 text-red-600 dark:bg-red-500/15 dark:text-red-300",
    dotClass: "bg-red-500",
  },
};

export const ACCOUNTS_DEMO_NOTICE =
  "Kết nối demo chỉ đổi trạng thái tạm trong phiên · không có OAuth thật và không gọi API nền tảng.";
