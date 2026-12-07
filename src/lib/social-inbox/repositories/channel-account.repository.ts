import type {
  ChannelAccount,
  ChannelAccountStatus,
  ChannelProvider,
} from "@/types/social-inbox";

export interface ChannelAccountRepository {
  findById(accountId: string): Promise<ChannelAccount | null>;
  findByProviderAccount(
    provider: ChannelProvider,
    externalAccountId: string
  ): Promise<ChannelAccount | null>;
  list(): Promise<ChannelAccount[]>;
  save(account: ChannelAccount): Promise<ChannelAccount>;
  updateStatus(
    accountId: string,
    status: ChannelAccountStatus
  ): Promise<ChannelAccount | null>;
  delete(accountId: string): Promise<void>;
}
