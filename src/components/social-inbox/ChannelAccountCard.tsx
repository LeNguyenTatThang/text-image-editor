"use client";

import type { ChannelAccount } from "@/types/social-inbox";
import {
  ACCOUNT_STATUS_PRESENTATION,
} from "@/lib/social-inbox/accounts";
import { formatDate } from "@/lib/social-inbox/format";
import { PROVIDER_PRESENTATION } from "@/lib/social-inbox/providers";
import ContactAvatar from "./ContactAvatar";
import ProviderBadge from "./ProviderBadge";
import { LinkIcon, UnlinkIcon } from "./icons";

interface ChannelAccountCardProps {
  account: ChannelAccount;
  isUpdating: boolean;
  isDisabled: boolean;
  onConnect: (accountId: string) => void;
  onDisconnect: (accountId: string) => void;
}

export default function ChannelAccountCard({
  account,
  isUpdating,
  isDisabled,
  onConnect,
  onDisconnect,
}: ChannelAccountCardProps) {
  const presentation = PROVIDER_PRESENTATION[account.provider];
  const status = ACCOUNT_STATUS_PRESENTATION[account.status];
  const isConnected = account.status === "connected";

  return (
    <article className="flex flex-col rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/50">
      <div className="flex items-start gap-3">
        <ContactAvatar
          name={account.accountName}
          provider={account.provider}
          size="lg"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="truncate text-sm font-bold">
              {account.accountName}
            </h2>
            <ProviderBadge provider={account.provider} />
          </div>

          <p className="mt-0.5 truncate text-[10px] text-zinc-500 dark:text-zinc-400">
            {account.externalAccountId}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${status.badgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`} />
              {status.label}
            </span>

            {isConnected && (
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                Từ {formatDate(account.connectedAt)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-100 pt-3 dark:border-zinc-800/70">
        <p className="min-w-0 text-[10px] text-zinc-400 dark:text-zinc-500">
          {presentation.label} · demo
        </p>

        <button
          type="button"
          onClick={() =>
            isConnected
              ? onDisconnect(account.id)
              : onConnect(account.id)
          }
          disabled={isDisabled}
          aria-busy={isUpdating}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            isConnected
              ? "border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20"
              : "bg-[#1677FF] text-white shadow-sm shadow-[#1677FF]/20 hover:bg-[#1677FF]/90 dark:bg-[#00D9FF] dark:text-[#020B2D] dark:hover:bg-[#00D9FF]/90"
          }`}
        >
          {isUpdating ? (
            "Đang xử lý..."
          ) : isConnected ? (
            <>
              <UnlinkIcon className="h-3.5 w-3.5" />
              Ngắt kết nối
            </>
          ) : (
            <>
              <LinkIcon className="h-3.5 w-3.5" />
              {account.status === "error"
                ? "Kết nối lại demo"
                : "Kết nối demo"}
            </>
          )}
        </button>
      </div>
    </article>
  );
}
