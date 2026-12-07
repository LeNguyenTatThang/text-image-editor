export class SocialInboxError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export class ValidationError extends SocialInboxError {
  constructor(message: string) {
    super(message, "VALIDATION_ERROR");
  }
}

export class NotFoundError extends SocialInboxError {
  constructor(message: string) {
    super(message, "NOT_FOUND");
  }
}

export class ChannelUnavailableError extends SocialInboxError {
  constructor(message: string) {
    super(message, "CHANNEL_UNAVAILABLE");
  }
}

export class AdapterNotConfiguredError extends SocialInboxError {
  constructor(provider: string) {
    super(
      `No channel adapter configured for provider "${provider}"`,
      "ADAPTER_NOT_CONFIGURED"
    );
  }
}

export class ProviderSendError extends SocialInboxError {
  readonly providerError: string;

  constructor(providerError: string) {
    super(`Provider failed to send message: ${providerError}`, "PROVIDER_SEND_FAILED");
    this.providerError = providerError;
  }
}
