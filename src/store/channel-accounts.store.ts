import { create } from "zustand";
import type {
  ChannelAccount,
  ChannelAccountStatus,
} from "@/types/social-inbox";
import { createInMemorySocialInboxContainer } from "@/lib/social-inbox/container";
import { MOCK_CHANNEL_ACCOUNTS } from "@/lib/social-inbox/mock-data";

interface ChannelAccountsState {
  accounts: ChannelAccount[];
  isLoading: boolean;
  hasLoaded: boolean;
  updatingAccountId: string | null;
  error: string | null;
}

interface ChannelAccountsActions {
  loadAccounts: () => Promise<void>;
  connectDemo: (accountId: string) => Promise<ChannelAccount | null>;
  disconnectDemo: (accountId: string) => Promise<ChannelAccount | null>;
  resetAccounts: () => void;
}

type ChannelAccountsStore = ChannelAccountsState & ChannelAccountsActions;

function createDemoContainer() {
  return createInMemorySocialInboxContainer({
    channelAccounts: MOCK_CHANNEL_ACCOUNTS,
  });
}

let demoContainer = createDemoContainer();

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Không thể cập nhật kết nối demo.";
}

const initialState: ChannelAccountsState = {
  accounts: [],
  isLoading: false,
  hasLoaded: false,
  updatingAccountId: null,
  error: null,
};

export const useChannelAccountsStore = create<ChannelAccountsStore>(
  (set, get) => {
    const updateStatus = async (
      accountId: string,
      status: ChannelAccountStatus
    ): Promise<ChannelAccount | null> => {
      if (get().updatingAccountId) return null;

      set({ updatingAccountId: accountId, error: null });

      try {
        const updated = await demoContainer.services.channelAccounts.setStatus(
          accountId,
          status
        );

        set((state) => ({
          accounts: state.accounts.map((account) =>
            account.id === updated.id ? updated : account
          ),
          updatingAccountId: null,
        }));

        return updated;
      } catch (error) {
        set({
          updatingAccountId: null,
          error: getErrorMessage(error),
        });
        return null;
      }
    };

    return {
      ...initialState,

      loadAccounts: async () => {
        if (get().hasLoaded || get().isLoading) return;

        set({ isLoading: true, hasLoaded: true, error: null });

        try {
          const accounts =
            await demoContainer.services.channelAccounts.list();
          set({ accounts, isLoading: false });
        } catch (error) {
          set({ isLoading: false, error: getErrorMessage(error) });
        }
      },

      connectDemo: (accountId) => updateStatus(accountId, "connected"),
      disconnectDemo: (accountId) => updateStatus(accountId, "disconnected"),

      resetAccounts: () => {
        demoContainer = createDemoContainer();
        set({ ...initialState });
      },
    };
  }
);
