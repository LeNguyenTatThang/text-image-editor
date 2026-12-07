import type { ChannelProvider } from "@/types/social-inbox";
import { PROVIDER_PRESENTATION } from "@/lib/social-inbox/providers";
import { getInitials } from "@/lib/social-inbox/format";

const SIZE_CLASSES = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-10 w-10 text-xs",
  lg: "h-11 w-11 text-sm",
} as const;

interface ContactAvatarProps {
  name: string;
  provider: ChannelProvider;
  size?: keyof typeof SIZE_CLASSES;
}

export default function ContactAvatar({
  name,
  provider,
  size = "md",
}: ContactAvatarProps) {
  const presentation = PROVIDER_PRESENTATION[provider];

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${presentation.avatarClass} font-bold text-white shadow-sm ${SIZE_CLASSES[size]}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
