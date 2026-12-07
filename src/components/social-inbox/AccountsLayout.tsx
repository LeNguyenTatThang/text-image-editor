"use client";

import Link from "next/link";
import { toast } from "sonner";
import { useChannelAccountsDemo } from "@/hooks/useChannelAccountsDemo";
import { ACCOUNTS_DEMO_NOTICE } from "@/lib/social-inbox/accounts";
import { PROVIDER_PRESENTATION } from "@/lib/social-inbox/providers";
import { useChannelAccountsStore } from "@/store/channel-accounts.store";
import { CHANNEL_PROVIDERS } from "@/types/social-inbox";
import ChannelAccountCard from "./ChannelAccountCard";
import InboxSidebar from "./InboxSidebar";
import { ChevronLeftIcon, UsersIcon } from "./icons";

function AccountCardSkeleton() {
  return (
    <div
      className="h-44 animate-pulse rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/50"
      aria-hidden="true"
    />
  );
}

function SummaryCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/50">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold leading-none">{value}</p>
      <p className="mt-1.5 text-[10px] text-zinc-400 dark:text-zinc-500">
        {hint}
      </p>
    </div>
  );
}

export default function AccountsLayout() {
  useChannelAccountsDemo();

  const accounts = useChannelAccountsStore((state) => state.accounts);
  const isLoading = useChannelAccountsStore((state) => state.isLoading);
  const updatingAccountId = useChannelAccountsStore(
    (state) => state.updatingAccountId
  );
  const error = useChannelAccountsStore((state) => state.error);
  const connectDemo = useChannelAccountsStore((state) => state.connectDemo);
  const disconnectDemo = useChannelAccountsStore(
    (state) => state.disconnectDemo
  );

  const totalAccounts = CHANNEL_PROVIDERS.length;
  const connectedCount = accounts.filter(
    (account) => account.status === "connected"
  ).length;
  const disconnectedCount = totalAccounts - connectedCount;

  const handleConnect = async (accountId: string) => {
    const updated = await connectDemo(accountId);
    if (!updated) {
      toast.error("Không thể cập nhật trạng thái kết nối demo.");
      return;
    }

    toast.success(
      `Đã bật kết nối demo ${PROVIDER_PRESENTATION[updated.provider].shortLabel}.`
    );
  };

  const handleDisconnect = async (accountId: string) => {
    const updated = await disconnectDemo(accountId);
    if (!updated) {
      toast.error("Không thể cập nhật trạng thái kết nối demo.");
      return;
    }

    toast.info(
      `Đã ngắt kết nối demo ${PROVIDER_PRESENTATION[updated.provider].shortLabel}.`
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F5FAFF] font-sans text-[#020B2D] dark:bg-[#020B2D] dark:text-[#F5FAFF]">
      <InboxSidebar />

      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
        <header className="sticky top-0 z-10 border-b border-zinc-200/70 bg-[#F5FAFF]/90 backdrop-blur dark:border-zinc-800/70 dark:bg-[#020B2D]/90">
          <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
            <Link
              href="/inbox"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 md:hidden"
              aria-label="Quay lại hộp thư"
            >
              <ChevronLeftIcon />
            </Link>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1677FF] to-[#00D9FF] text-white shadow-lg shadow-[#1677FF]/20">
              <UsersIcon className="h-5 w-5" />
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-bold">
                Tài khoản kênh
              </h1>
              <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                Quản lý kết nối Facebook, Instagram và Zalo OA
              </p>
            </div>

            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              Demo
            </span>
          </div>
        </header>

        <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-6">
          <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-700 dark:text-amber-300">
            {ACCOUNTS_DEMO_NOTICE}
          </p>

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-[11px] font-medium text-red-600 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <section
            aria-label="Tổng quan tài khoản kênh"
            className="mt-4 grid gap-3 sm:grid-cols-3"
          >
            <SummaryCard
              label="Đã kết nối"
              value={`${connectedCount}/${totalAccounts}`}
              hint="Sẵn sàng cho dữ liệu demo"
            />
            <SummaryCard
              label="Cần kết nối"
              value={`${disconnectedCount}`}
              hint="Bấm kết nối demo bên dưới"
            />
            <SummaryCard
              label="Nền tảng hỗ trợ"
              value={`${totalAccounts}`}
              hint="Facebook · Instagram · Zalo"
            />
          </section>

          <section aria-labelledby="accounts-heading" className="mt-6">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 id="accounts-heading" className="text-sm font-bold">
                  Kênh đã cấu hình
                </h2>
                <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Trạng thái kết nối chỉ lưu tạm trong phiên trình duyệt.
                </p>
              </div>

              <span className="shrink-0 text-[10px] text-zinc-400 dark:text-zinc-500">
                {accounts.length} kênh
              </span>
            </div>

            <div className="mt-3">
              {isLoading && accounts.length === 0 ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {[0, 1, 2].map((item) => (
                    <AccountCardSkeleton key={item} />
                  ))}
                </div>
              ) : accounts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
                  <UsersIcon className="mx-auto h-6 w-6 text-zinc-300 dark:text-zinc-600" />
                  <p className="mt-2 text-xs font-semibold">
                    Chưa có tài khoản demo
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                    Tải lại trang để khởi tạo dữ liệu mẫu.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {accounts.map((account) => (
                    <ChannelAccountCard
                      key={account.id}
                      account={account}
                      isUpdating={updatingAccountId === account.id}
                      isDisabled={updatingAccountId !== null}
                      onConnect={handleConnect}
                      onDisconnect={handleDisconnect}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="mt-6 rounded-2xl border border-dashed border-[#1677FF]/30 bg-[#1677FF]/5 p-4 dark:border-[#00D9FF]/30 dark:bg-[#00D9FF]/5">
            <p className="text-xs font-bold">
              Kết nối thật sẽ được bật ở giai đoạn sau
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
              Bản demo chỉ cập nhật trạng thái trong bộ nhớ tạm. OAuth, mã hoá
              token và webhook sẽ chạy server-side khi tích hợp API chính thức
              của Facebook, Instagram và Zalo.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
