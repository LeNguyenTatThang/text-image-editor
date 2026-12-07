import type {
  ChannelAccount,
  ChannelAccountStatus,
} from "@/types/social-inbox";
import { NotFoundError } from "../errors";
import type { ChannelAccountRepository } from "../repositories/channel-account.repository";

export class ChannelAccountService {
  constructor(
    private readonly channelAccounts: ChannelAccountRepository,
    private readonly now: () => Date = () => new Date()
  ) {}

  list(): Promise<ChannelAccount[]> {
    return this.channelAccounts.list();
  }

  async getById(accountId: string): Promise<ChannelAccount> {
    const account = await this.channelAccounts.findById(accountId);
    if (!account) {
      throw new NotFoundError(`Channel account ${accountId} not found`);
    }

    return account;
  }

  /**
   * Demo-only status change. A real connection must complete the provider's
   * OAuth flow and store tokens server-side before this is called.
   */
  async setStatus(
    accountId: string,
    status: ChannelAccountStatus
  ): Promise<ChannelAccount> {
    const account = await this.getById(accountId);
    const now = this.now().toISOString();

    return this.channelAccounts.save({
      ...account,
      status,
      connectedAt: status === "connected" ? now : account.connectedAt,
      updatedAt: now,
    });
  }
}
