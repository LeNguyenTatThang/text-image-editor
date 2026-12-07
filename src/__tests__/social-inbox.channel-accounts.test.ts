import { beforeEach, describe, expect, it } from "vitest";
import { NotFoundError } from "@/lib/social-inbox/errors";
import { InMemoryChannelAccountRepository } from "@/lib/social-inbox/repositories/in-memory/in-memory-channel-account.repository";
import { ChannelAccountService } from "@/lib/social-inbox/services/channel-account.service";
import { useChannelAccountsStore } from "@/store/channel-accounts.store";
import { makeChannelAccount } from "./social-inbox.fixtures";

const fixedNow = () => new Date("2026-12-07T12:00:00.000Z");

describe("ChannelAccountService", () => {
  it("lists accounts and toggles their connection status", async () => {
    const repository = new InMemoryChannelAccountRepository([
      makeChannelAccount(),
    ]);
    const service = new ChannelAccountService(repository, fixedNow);

    expect(await service.list()).toHaveLength(1);

    const disconnected = await service.setStatus("acc-1", "disconnected");
    expect(disconnected.status).toBe("disconnected");
    expect(disconnected.connectedAt).toBe("2026-12-01T00:00:00.000Z");
    expect(disconnected.updatedAt).toBe("2026-12-07T12:00:00.000Z");

    const connected = await service.setStatus("acc-1", "connected");
    expect(connected.status).toBe("connected");
    expect(connected.connectedAt).toBe("2026-12-07T12:00:00.000Z");
    expect(connected.updatedAt).toBe("2026-12-07T12:00:00.000Z");
  });

  it("throws NotFoundError for a missing account", async () => {
    const service = new ChannelAccountService(
      new InMemoryChannelAccountRepository(),
      fixedNow
    );

    await expect(service.getById("missing")).rejects.toBeInstanceOf(
      NotFoundError
    );
  });
});

describe("Channel accounts demo store", () => {
  beforeEach(() => {
    useChannelAccountsStore.getState().resetAccounts();
  });

  it("loads seeded demo accounts", async () => {
    await useChannelAccountsStore.getState().loadAccounts();

    const state = useChannelAccountsStore.getState();
    expect(state.accounts).toHaveLength(3);
    expect(state.hasLoaded).toBe(true);
    expect(state.isLoading).toBe(false);
    expect(
      state.accounts.find((account) => account.provider === "zalo")?.status
    ).toBe("disconnected");
  });

  it("connects and disconnects an account", async () => {
    await useChannelAccountsStore.getState().loadAccounts();

    const zalo = useChannelAccountsStore
      .getState()
      .accounts.find((account) => account.provider === "zalo");
    expect(zalo).toBeDefined();

    const connected = await useChannelAccountsStore
      .getState()
      .connectDemo(zalo!.id);
    expect(connected?.status).toBe("connected");
    expect(
      useChannelAccountsStore
        .getState()
        .accounts.find((account) => account.id === zalo!.id)?.status
    ).toBe("connected");

    const disconnected = await useChannelAccountsStore
      .getState()
      .disconnectDemo(zalo!.id);
    expect(disconnected?.status).toBe("disconnected");
    expect(
      useChannelAccountsStore
        .getState()
        .accounts.find((account) => account.id === zalo!.id)?.status
    ).toBe("disconnected");
  });

  it("returns null and records an error for an unknown account", async () => {
    await useChannelAccountsStore.getState().loadAccounts();

    const result = await useChannelAccountsStore
      .getState()
      .connectDemo("missing");

    expect(result).toBeNull();
    expect(useChannelAccountsStore.getState().error).toBeTruthy();
    expect(useChannelAccountsStore.getState().updatingAccountId).toBeNull();
  });

  it("resets demo accounts and repository state", async () => {
    await useChannelAccountsStore.getState().loadAccounts();
    await useChannelAccountsStore.getState().connectDemo("acc-zalo-rv");

    useChannelAccountsStore.getState().resetAccounts();

    const state = useChannelAccountsStore.getState();
    expect(state.accounts).toHaveLength(0);
    expect(state.hasLoaded).toBe(false);
    expect(state.error).toBeNull();

    await useChannelAccountsStore.getState().loadAccounts();
    expect(
      useChannelAccountsStore
        .getState()
        .accounts.find((account) => account.id === "acc-zalo-rv")?.status
    ).toBe("disconnected");
  });
});
