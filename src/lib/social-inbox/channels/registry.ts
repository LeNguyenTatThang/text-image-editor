import type { ChannelProvider } from "@/types/social-inbox";
import { AdapterNotConfiguredError } from "../errors";
import type { ChannelAdapter } from "./types";

export class ChannelAdapterRegistry {
  private readonly adapters = new Map<ChannelProvider, ChannelAdapter>();

  register(adapter: ChannelAdapter): this {
    this.adapters.set(adapter.provider, adapter);
    return this;
  }

  has(provider: ChannelProvider): boolean {
    return this.adapters.has(provider);
  }

  get(provider: ChannelProvider): ChannelAdapter {
    const adapter = this.adapters.get(provider);
    if (!adapter) throw new AdapterNotConfiguredError(provider);
    return adapter;
  }

  list(): ChannelAdapter[] {
    return Array.from(this.adapters.values());
  }
}
