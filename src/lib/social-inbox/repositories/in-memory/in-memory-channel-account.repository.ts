import type {
  ChannelAccount,
  ChannelAccountStatus,
  ChannelProvider,
} from "@/types/social-inbox";
import type { ChannelAccountRepository } from "../channel-account.repository";

function cloneAccount(account: ChannelAccount): ChannelAccount {
  return { ...account };
}

export class InMemoryChannelAccountRepository
  implements ChannelAccountRepository
{
  private readonly accounts = new Map<string, ChannelAccount>();

  constructor(seed: ChannelAccount[] = []) {
    for (const account of seed) {
      this.accounts.set(account.id, cloneAccount(account));
    }
  }

  async findById(accountId: string): Promise<ChannelAccount | null> {
    const account = this.accounts.get(accountId);
    return account ? cloneAccount(account) : null;
  }

  async findByProviderAccount(
    provider: ChannelProvider,
    externalAccountId: string
  ): Promise<ChannelAccount | null> {
    for (const account of this.accounts.values()) {
      if (
        account.provider === provider &&
        account.externalAccountId === externalAccountId
      ) {
        return cloneAccount(account);
      }
    }

    return null;
  }

  async list(): Promise<ChannelAccount[]> {
    return Array.from(this.accounts.values()).map(cloneAccount);
  }

  async save(account: ChannelAccount): Promise<ChannelAccount> {
    this.accounts.set(account.id, cloneAccount(account));
    return cloneAccount(account);
  }

  async updateStatus(
    accountId: string,
    status: ChannelAccountStatus
  ): Promise<ChannelAccount | null> {
    const current = this.accounts.get(accountId);
    if (!current) return null;

    const updated: ChannelAccount = {
      ...current,
      status,
      updatedAt: new Date().toISOString(),
    };

    this.accounts.set(accountId, updated);
    return cloneAccount(updated);
  }

  async delete(accountId: string): Promise<void> {
    this.accounts.delete(accountId);
  }
}
