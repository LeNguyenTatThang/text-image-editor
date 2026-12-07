import type { ChannelProvider } from "@/types/social-inbox";

interface ProviderPresentation {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
  avatarClass: string;
}

export const PROVIDER_PRESENTATION: Record<ChannelProvider, ProviderPresentation> = {
  facebook: {
    label: "Facebook Messenger",
    shortLabel: "Messenger",
    badgeClass:
      "bg-[#1877F2]/10 text-[#1877F2] dark:bg-[#1877F2]/15 dark:text-[#6AA9FF]",
    dotClass: "bg-[#1877F2]",
    avatarClass: "from-[#1877F2] to-[#00D9FF]",
  },
  instagram: {
    label: "Instagram Direct",
    shortLabel: "Instagram",
    badgeClass:
      "bg-[#E1306C]/10 text-[#C13584] dark:bg-[#E1306C]/15 dark:text-[#FF7AB6]",
    dotClass: "bg-[#E1306C]",
    avatarClass: "from-[#F58529] via-[#DD2A7B] to-[#8134AF]",
  },
  zalo: {
    label: "Zalo OA",
    shortLabel: "Zalo",
    badgeClass:
      "bg-[#0068FF]/10 text-[#0068FF] dark:bg-[#0068FF]/15 dark:text-[#7DB2FF]",
    dotClass: "bg-[#0068FF]",
    avatarClass: "from-[#0068FF] to-[#00C2FF]",
  },
};

export const PROVIDER_FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "zalo", label: "Zalo" },
] as const;
