"use client";

import { useEffect } from "react";
import { useChannelAccountsStore } from "@/store/channel-accounts.store";

export function useChannelAccountsDemo() {
  const hasLoaded = useChannelAccountsStore((state) => state.hasLoaded);
  const isLoading = useChannelAccountsStore((state) => state.isLoading);
  const loadAccounts = useChannelAccountsStore((state) => state.loadAccounts);

  useEffect(() => {
    if (!hasLoaded && !isLoading) {
      void loadAccounts();
    }
  }, [hasLoaded, isLoading, loadAccounts]);
}
