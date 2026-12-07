"use client";

import { PROVIDER_FILTERS } from "@/lib/social-inbox/providers";
import { useInboxStore } from "@/store/inbox.store";

export default function ChannelSelector() {
  const activeProviderFilter = useInboxStore(
    (state) => state.activeProviderFilter
  );
  const setActiveProviderFilter = useInboxStore(
    (state) => state.setActiveProviderFilter
  );

  return (
    <div
      className="mt-3 flex items-center gap-1 overflow-x-auto pb-0.5"
      role="group"
      aria-label="Lọc theo nền tảng"
    >
      {PROVIDER_FILTERS.map((filter) => {
        const isActive = activeProviderFilter === filter.value;

        return (
          <button
            key={filter.value}
            type="button"
            onClick={() => setActiveProviderFilter(filter.value)}
            aria-pressed={isActive}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
              isActive
                ? "bg-[#1677FF] text-white shadow-sm shadow-[#1677FF]/20 dark:bg-[#00D9FF] dark:text-[#020B2D]"
                : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            {filter.label}
          </button>
        );
      })}
    </div>
  );
}
