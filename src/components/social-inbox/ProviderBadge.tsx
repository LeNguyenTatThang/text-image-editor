import type { ChannelProvider } from "@/types/social-inbox";
import { PROVIDER_PRESENTATION } from "@/lib/social-inbox/providers";

interface ProviderBadgeProps {
  provider: ChannelProvider;
  className?: string;
}

export default function ProviderBadge({
  provider,
  className = "",
}: ProviderBadgeProps) {
  const presentation = PROVIDER_PRESENTATION[provider];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${presentation.badgeClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${presentation.dotClass}`} />
      {presentation.shortLabel}
    </span>
  );
}
