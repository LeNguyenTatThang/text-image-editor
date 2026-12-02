"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  {
    href: "/",
    label: "Text Format",
    icon: "M4 6h16M4 12h16m-7 6h7",
  },
  {
    href: "/ai-content",
    label: "AI Content",
    icon: "M13 10V3L4 14h7v7l9-11h-7z",
  },
  {
    href: "/ho-so",
    label: "Hồ sơ",
    icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  },
  {
    href: "/luu-y",
    label: "Lưu ý",
    icon: "M12 9v4m0 4h.01M10.29 3.86L2.82 17.03A2 2 0 004.55 20h14.9a2 2 0 001.73-2.97L13.71 3.86a2 2 0 00-3.42 0z",
  },
];

export default function EditorNav() {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-1 px-3 py-1.5 border-b border-zinc-200/60 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-900/30 shrink-0">
      {TABS.map((tab) => {
        const isActive = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all duration-150 ${
              isActive
                ? "bg-[#1677FF] text-white shadow-md shadow-[#1677FF]/20 dark:bg-[#00D9FF] dark:text-[#020B2D] dark:shadow-[#00D9FF]/20"
                : "text-zinc-500 hover:text-[#1677FF] hover:bg-[#1677FF]/5 dark:text-zinc-400 dark:hover:text-[#00D9FF] dark:hover:bg-[#00D9FF]/5"
            }`}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tab.icon} />
            </svg>
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
