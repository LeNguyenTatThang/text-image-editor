import { Buffer } from "node:buffer";
import type { ChannelAccount, MessageType } from "@/types/social-inbox";
import { ProviderSendError, ValidationError } from "../../errors";
import { verifyMetaSignature, verifyMetaSubscription } from "../meta-webhook";
import type {
  ChannelAdapter,
  NormalizedWebhookEvent,
  SendMessageInput,
  SendMessageResult,
  WebhookPayload,
  WebhookVerificationInput,
} from "../types";

const DEFAULT_GRAPH_API_VERSION = "v27.0";
const FACEBOOK_GRAPH_BASE_URL = "https://graph.facebook.com";
const INSTAGRAM_GRAPH_BASE_URL = "https://graph.instagram.com";
const MAX_TEXT_BYTES = 1000;

const IMAGE_ATTACHMENT_TYPES = new Set([
  "image",
  "sticker",
  "reel",
  "ig_reel",
  "post",
  "ig_post",
  "story_mention",
  "story",
  "ig_story",
  "media",
]);

const FILE_ATTACHMENT_TYPES = new Set(["file", "audio", "video", "share"]);

/**
 * Meta supports Instagram Messaging through two official hosting modes:
 * - `facebook_page`: a Page-linked Instagram professional account, using
 *   `graph.facebook.com` and a Page access token.
 * - `instagram_login`: Instagram API with Instagram Login, using
 *   `graph.instagram.com` and an Instagram user access token.
 */
export type InstagramMessagingMode = "facebook_page" | "instagram_login";

export interface InstagramMessagingAdapterOptions {
  /**
   * Meta app secret. Used server-side only for X-Hub-Signature-256 checks.
   */
  appSecret: string;
  /**
   * Value configured in the Meta App Dashboard webhook Verify Token field.
   */
  verifyToken: string;
  /**
   * Resolves the Page access token (`facebook_page`) or Instagram user access
   * token (`instagram_login`) from the account's accessTokenRef.
   * Never return or log the token outside the server request scope.
   */
  getAccessToken: (account: ChannelAccount) => Promise<string> | string;
  /**
   * Defaults to `facebook_page`, matching Meta's Instagram Messaging docs.
   */
  mode?: InstagramMessagingMode;
  graphApiVersion?: string;
  graphBaseUrl?: string;
  fetch?: typeof fetch;
  now?: () => Date;
}

interface InstagramEntry {
  id?: string;
  time?: number;
  messaging?: InstagramMessagingEvent[];
}

interface InstagramMessagingEvent {
  sender?: { id?: string };
  recipient?: { id?: string };
  timestamp?: number;
  message?: InstagramMessage;
  read?: InstagramRead;
}

interface InstagramMessage {
  mid?: string;
  text?: string;
  admin_text?: string;
  is_echo?: boolean;
  is_self?: boolean;
  is_deleted?: boolean;
  is_unsupported?: boolean;
  attachments?: InstagramAttachment[];
}

interface InstagramAttachment {
  type?: string;
  payload?: {
    url?: string;
    title?: string;
  };
}

interface InstagramRead {
  mid?: string;
}

interface InstagramWebhookPayload {
  object?: string;
  entry?: InstagramEntry[];
}

interface GraphSendResponse {
  recipient_id?: string;
  message_id?: string;
  error?: {
    message?: string;
    type?: string;
    code?: number;
    error_subcode?: number;
    fbtrace_id?: string;
  };
}

function toIsoString(timestamp: number | undefined, fallback: Date): string {
  if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) {
    return fallback.toISOString();
  }

  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? fallback.toISOString() : date.toISOString();
}

function resolveMessageType(
  attachmentType: string | undefined,
  hasText: boolean
): MessageType {
  if (!attachmentType) return hasText ? "text" : "unsupported";
  if (IMAGE_ATTACHMENT_TYPES.has(attachmentType)) return "image";
  if (FILE_ATTACHMENT_TYPES.has(attachmentType)) return "file";
  return "unsupported";
}

/**
 * Official Instagram Messaging adapter foundation.
 *
 * It maps Meta's documented Instagram Send API and Instagram webhooks payloads.
 * Credentials are injected; this adapter makes no network calls until
 * sendMessage is invoked with a resolved access token.
 */
export class InstagramMessagingAdapter implements ChannelAdapter {
  readonly provider = "instagram" as const;

  private readonly appSecret: string;
  private readonly verifyToken: string;
  private readonly getAccessToken: (
    account: ChannelAccount
  ) => Promise<string> | string;
  private readonly mode: InstagramMessagingMode;
  private readonly graphApiVersion: string;
  private readonly graphBaseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => Date;

  constructor(options: InstagramMessagingAdapterOptions) {
    if (!options.appSecret) {
      throw new ValidationError("Instagram app secret is required");
    }
    if (!options.verifyToken) {
      throw new ValidationError("Instagram verify token is required");
    }

    this.appSecret = options.appSecret;
    this.verifyToken = options.verifyToken;
    this.getAccessToken = options.getAccessToken;
    this.mode = options.mode ?? "facebook_page";
    this.graphApiVersion =
      options.graphApiVersion ?? DEFAULT_GRAPH_API_VERSION;
    this.graphBaseUrl = (
      options.graphBaseUrl ??
      (this.mode === "facebook_page"
        ? FACEBOOK_GRAPH_BASE_URL
        : INSTAGRAM_GRAPH_BASE_URL)
    ).replace(/\/+$/, "");
    this.fetchImpl = options.fetch ?? fetch;
    this.now = options.now ?? (() => new Date());
  }

  canSendMessage(channelAccount: ChannelAccount): boolean {
    return (
      channelAccount.provider === this.provider &&
      channelAccount.status === "connected"
    );
  }

  async sendMessage(input: SendMessageInput): Promise<SendMessageResult> {
    if (input.channelAccount.provider !== this.provider) {
      throw new ValidationError(
        `Instagram adapter cannot send for ${input.channelAccount.provider}`
      );
    }

    const message = this.buildMessage(input);
    const accessToken = await this.getAccessToken(input.channelAccount);
    const target =
      this.mode === "facebook_page"
        ? "me"
        : encodeURIComponent(input.channelAccount.externalAccountId);
    const url = `${this.graphBaseUrl}/${this.graphApiVersion}/${target}/messages`;

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          recipient: { id: input.externalRecipientId },
          message,
        }),
      });
    } catch (error) {
      throw new ProviderSendError(
        error instanceof Error ? error.message : "Graph API request failed"
      );
    }

    let data: GraphSendResponse;
    try {
      data = (await response.json()) as GraphSendResponse;
    } catch {
      data = {};
    }

    if (!response.ok || data.error) {
      throw new ProviderSendError(
        data.error?.message ?? `Graph API returned HTTP ${response.status}`
      );
    }

    if (!data.message_id) {
      throw new ProviderSendError(
        "Graph API response did not include message_id"
      );
    }

    return {
      externalMessageId: data.message_id,
      status: "sent",
      sentAt: this.now().toISOString(),
    };
  }

  async verifyWebhook(input: WebhookVerificationInput): Promise<boolean> {
    return verifyMetaSignature(input, this.appSecret);
  }

  verifySubscription(
    query: Record<string, string | undefined>
  ): string | null {
    return verifyMetaSubscription(query, this.verifyToken);
  }

  async parseWebhook(
    input: WebhookPayload
  ): Promise<NormalizedWebhookEvent[]> {
    if (!(await this.verifyWebhook(input))) {
      throw new ValidationError("Invalid webhook signature");
    }

    let payload: InstagramWebhookPayload;
    try {
      payload = JSON.parse(input.rawBody) as InstagramWebhookPayload;
    } catch {
      throw new ValidationError("Invalid webhook payload");
    }

    if (payload.object !== "instagram") {
      throw new ValidationError("Unsupported webhook object");
    }

    const fallbackDate = this.now();
    const events: NormalizedWebhookEvent[] = [];

    for (const entry of payload.entry ?? []) {
      const instagramId = entry.id ?? null;

      for (const item of entry.messaging ?? []) {
        const occurredAt = toIsoString(
          item.timestamp ?? entry.time,
          fallbackDate
        );

        if (
          item.message &&
          !item.message.is_echo &&
          !item.message.is_self &&
          !item.message.admin_text
        ) {
          const event = this.normalizeInboundMessage(
            item,
            instagramId,
            occurredAt
          );
          if (event) events.push(event);
          continue;
        }

        const readMid = item.read?.mid;
        if (readMid) {
          events.push({
            provider: this.provider,
            externalEventId: `read:${readMid}`,
            kind: "message_status",
            occurredAt,
            statusUpdate: {
              externalMessageId: readMid,
              status: "read",
            },
            raw: item,
          });
        }
      }
    }

    return events;
  }

  private buildMessage(input: SendMessageInput): Record<string, unknown> {
    if (input.messageType === "text") {
      if (!input.content.trim()) {
        throw new ValidationError("Message content is required");
      }
      if (Buffer.byteLength(input.content, "utf8") > MAX_TEXT_BYTES) {
        throw new ValidationError(
          `Instagram text messages must be ${MAX_TEXT_BYTES} bytes or less`
        );
      }
      return { text: input.content };
    }

    if (input.messageType === "image" || input.messageType === "file") {
      if (!input.mediaUrl) {
        throw new ValidationError(
          `mediaUrl is required for ${input.messageType} messages`
        );
      }

      const attachment = {
        type: input.messageType,
        payload: { url: input.mediaUrl },
      };

      if (this.mode === "instagram_login" && input.messageType === "image") {
        return { attachments: attachment };
      }

      return { attachment };
    }

    throw new ValidationError(
      `Unsupported Instagram message type: ${input.messageType}`
    );
  }

  private normalizeInboundMessage(
    item: InstagramMessagingEvent,
    instagramId: string | null,
    occurredAt: string
  ): NormalizedWebhookEvent | null {
    const message = item.message;
    const senderId = item.sender?.id;

    if (!message?.mid || !senderId || message.is_deleted) return null;

    const attachments = message.attachments ?? [];
    const firstAttachment = attachments[0];
    const attachmentType = firstAttachment?.type;
    const hasText = Boolean(message.text?.trim());
    const messageType = message.is_unsupported
      ? "unsupported"
      : resolveMessageType(attachmentType, hasText);

    const fallbackContent = message.is_unsupported
      ? "Tin nhắn không được hỗ trợ"
      : attachments.length > 0
        ? "Tệp đính kèm"
        : "Tin nhắn Instagram";

    const content =
      message.text?.trim() ||
      firstAttachment?.payload?.title ||
      firstAttachment?.payload?.url ||
      fallbackContent;

    return {
      provider: this.provider,
      externalEventId: message.mid,
      kind: "inbound_message",
      occurredAt,
      inboundMessage: {
        externalAccountId: instagramId ?? item.recipient?.id ?? null,
        externalConversationId: senderId,
        externalContactId: senderId,
        contactName: "Khách Instagram",
        contactAvatar: null,
        externalMessageId: message.mid,
        content,
        messageType,
        mediaUrl: message.is_unsupported
          ? null
          : firstAttachment?.payload?.url ?? null,
        createdAt: occurredAt,
        providerMetadata: {
          instagramId,
          senderId,
          recipientId: item.recipient?.id ?? null,
          isUnsupported: Boolean(message.is_unsupported),
          hasAdminText: Boolean(message.admin_text),
          attachmentTypes: attachments
            .map((attachment) => attachment.type)
            .filter((type): type is string => Boolean(type)),
        },
      },
      raw: item,
    };
  }
}
