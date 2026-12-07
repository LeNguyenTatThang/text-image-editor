"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/components/ThemeProvider";
import {
  InboxIcon,
  MoonIcon,
  PenIcon,
  SettingsIcon,
  SunIcon,
  UsersIcon,
} from "./icons";

interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  href?: string;
  active?: boolean;
  disabled?: boolean;
  hint?: string;
}

function SidebarItem({
  icon,
  label,
  href,
  active,
  disabled,
  hint,
}: SidebarItemProps) {
  const className = `flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-xs font-semibold transition-all md:justify-center lg:justify-start ${
    active
      ? "bg-[#1677FF] text-white shadow-md shadow-[#1677FF]/20 dark:bg-[#00D9FF] dark:text-[#020B2D] dark:shadow-[#00D9FF]/20"
      : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-white"
  } disabled:cursor-not-allowed disabled:opacity-50`;

  const content = (
    <>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center">
        {icon}
      </span>
      <span className="hidden flex-1 text-left lg:inline">{label}</span>
      {hint && (
        <span className="hidden text-[9px] font-medium opacity-70 lg:inline">
          {hint}
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <Link href={href} title={hint ?? label} className={className}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      title={hint ?? label}
      className={className}
    >
      {content}
    </button>
  );
}

export default function InboxSidebar() {
  const { theme, toggle } = useTheme();
  const pathname = usePathname();
  const isInbox = pathname === "/inbox";
  const isAccounts = pathname.startsWith("/inbox/accounts");

  return (
    <aside className="hidden shrink-0 flex-col border-r border-zinc-200/70 bg-white/80 backdrop-blur dark:border-zinc-800/70 dark:bg-[#020B2D]/80 md:flex md:w-16 lg:w-60">
      <div className="flex h-16 items-center gap-2 px-3 lg:px-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1677FF] to-[#00D9FF] text-white shadow-lg shadow-[#1677FF]/20">
          <InboxIcon className="h-5 w-5" />
        </div>
        <div className="hidden lg:block">
          <p className="text-sm font-bold leading-tight">Social Inbox</p>
          <p className="text-[10px] text-zinc-500 dark:text-zinc-400">Đa nền tảng</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-2 py-2 lg:px-3">
        <SidebarItem
          icon={<InboxIcon />}
          label="Hộp thư"
          href="/inbox"
          active={isInbox}
        />
        <SidebarItem
          icon={<UsersIcon />}
          label="Tài khoản"
          href="/inbox/accounts"
          active={isAccounts}
        />
        <SidebarItem
          icon={<SettingsIcon />}
          label="Cài đặt"
          disabled
          hint="Sắp có"
        />
      </nav>

      <div className="space-y-1 border-t border-zinc-200/70 px-2 py-2 dark:border-zinc-800/70 lg:px-3">
        <Link
          href="/"
          className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-xs font-semibold text-zinc-500 transition-all hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-white md:justify-center lg:justify-start"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center">
            <PenIcon />
          </span>
          <span className="hidden flex-1 text-left lg:inline">Image Editor</span>
        </Link>

        <button
          type="button"
          onClick={toggle}
          className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-xs font-semibold text-zinc-500 transition-all hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-white md:justify-center lg:justify-start"
          title={theme === "dark" ? "Chế độ sáng" : "Chế độ tối"}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center">
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </span>
          <span className="hidden flex-1 text-left lg:inline">
            {theme === "dark" ? "Chế độ sáng" : "Chế độ tối"}
          </span>
        </button>
      </div>
    </aside>
  );
}
