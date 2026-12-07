import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  InstagramMessagingAdapter,
  type InstagramMessagingAdapterOptions,
} from "@/lib/social-inbox/channels/adapters/instagram-messaging.adapter";
import type { SendMessageInput } from "@/lib/social-inbox/channels/types";
import {
  ProviderSendError,
  ValidationError,
} from "@/lib/social-inbox/errors";
import { makeChannelAccount } from "./social-inbox.fixtures";

const APP_SECRET = "app-secret";
const VERIFY_TOKEN = "verify-token";
const fixedNow = () => new Date("2026-12-07T10:00:00.000Z");

function sign(rawBody: string, secret = APP_SECRET): string {
  const digest = createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");
  return `sha256=${digest}`;
}

function jsonResponse(
  body: unknown,
  init: { ok?: boolean; status?: number } = {}
): Response {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: async () => body,
  } as Response;
}

function createFetchMock(getResponse: () => Response) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    void input;
    void init;
    return getResponse();
  });
}

function createAdapter(
  overrides: Partial<InstagramMessagingAdapterOptions> = {}
): InstagramMessagingAdapter {
  return new InstagramMessagingAdapter({
    appSecret: APP_SECRET,
    verifyToken: VERIFY_TOKEN,
    getAccessToken: () => "instagram-token",
    now: fixedNow,
    ...overrides,
  });
}

function makeInstagramAccount() {
  return makeChannelAccount({
    id: "acc-ig-1",
    provider: "instagram",
    externalAccountId: "ig-account-1",
    accountName: "RV Studio",
    accessTokenRef: "vault://demo/instagram",
  });
}

function makeSendInput(
  overrides: Partial<SendMessageInput> = {}
): SendMessageInput {
  return {
    channelAccount: makeInstagramAccount(),
    externalConversationId: "igsid-1",
    externalRecipientId: "igsid-1",
    content: "Hello",
    messageType: "text",
    ...overrides,
  };
}

describe("InstagramMessagingAdapter send", () => {
  it("sends a text message through the Page-linked Graph endpoint", async () => {
    const fetchMock = createFetchMock(() =>
      jsonResponse({ recipient_id: "igsid-1", message_id: "mid-out-1" })
    );
    const adapter = createAdapter({ fetch: fetchMock });

    const result = await adapter.sendMessage(makeSendInput());

    expect(result).toEqual({
      externalMessageId: "mid-out-1",
      status: "sent",
      sentAt: "2026-12-07T10:00:00.000Z",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://graph.facebook.com/v27.0/me/messages");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({
      "Content-Type": "application/json",
      Authorization: "Bearer instagram-token",
    });
    expect(JSON.parse(init?.body as string)).toEqual({
      recipient: { id: "igsid-1" },
      message: { text: "Hello" },
    });
  });

  it("sends a text message through the Instagram Login endpoint", async () => {
    const fetchMock = createFetchMock(() =>
      jsonResponse({ recipient_id: "igsid-1", message_id: "mid-out-2" })
    );
    const adapter = createAdapter({
      mode: "instagram_login",
      fetch: fetchMock,
    });

    const result = await adapter.sendMessage(makeSendInput());

    expect(result.externalMessageId).toBe("mid-out-2");
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://graph.instagram.com/v27.0/ig-account-1/messages"
    );
  });

  it("uses the documented attachment shape for each hosting mode", async () => {
    const pageFetch = createFetchMock(() =>
      jsonResponse({ message_id: "mid-image-page" })
    );
    const loginFetch = createFetchMock(() =>
      jsonResponse({ message_id: "mid-image-login" })
    );

    const pageAdapter = createAdapter({ fetch: pageFetch });
    const loginAdapter = createAdapter({
      mode: "instagram_login",
      fetch: loginFetch,
    });

    const imageInput = makeSendInput({
      messageType: "image",
      mediaUrl: "https://cdn.example.com/image.png",
      content: "Ảnh",
    });

    await pageAdapter.sendMessage(imageInput);
    expect(JSON.parse(pageFetch.mock.calls[0][1]?.body as string)).toEqual({
      recipient: { id: "igsid-1" },
      message: {
        attachment: {
          type: "image",
          payload: { url: "https://cdn.example.com/image.png" },
        },
      },
    });

    await loginAdapter.sendMessage(imageInput);
    expect(JSON.parse(loginFetch.mock.calls[0][1]?.body as string)).toEqual({
      recipient: { id: "igsid-1" },
      message: {
        attachments: {
          type: "image",
          payload: { url: "https://cdn.example.com/image.png" },
        },
      },
    });

    await loginAdapter.sendMessage(
      makeSendInput({
        messageType: "file",
        mediaUrl: "https://cdn.example.com/report.pdf",
        content: "Tệp",
      })
    );
    expect(JSON.parse(loginFetch.mock.calls[1][1]?.body as string)).toEqual({
      recipient: { id: "igsid-1" },
      message: {
        attachment: {
          type: "file",
          payload: { url: "https://cdn.example.com/report.pdf" },
        },
      },
    });

    await expect(
      pageAdapter.sendMessage(makeSendInput({ messageType: "file" }))
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      pageAdapter.sendMessage(makeSendInput({ messageType: "unsupported" }))
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects empty, oversized and mismatched-provider messages", async () => {
    const adapter = createAdapter();

    await expect(
      adapter.sendMessage(makeSendInput({ content: "   " }))
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      adapter.sendMessage(makeSendInput({ content: "é".repeat(501) }))
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      adapter.sendMessage(
        makeSendInput({
          channelAccount: makeChannelAccount({ provider: "facebook" }),
        })
      )
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("surfaces Graph API errors as provider send failures", async () => {
    const fetchMock = createFetchMock(() =>
      jsonResponse(
        { error: { message: "Invalid OAuth access token.", code: 190 } },
        { ok: false, status: 400 }
      )
    );
    const adapter = createAdapter({ fetch: fetchMock });

    await expect(
      adapter.sendMessage(makeSendInput())
    ).rejects.toBeInstanceOf(ProviderSendError);
    await expect(adapter.sendMessage(makeSendInput())).rejects.toThrow(
      "Invalid OAuth access token."
    );
  });

  it("requires message_id in successful Graph responses", async () => {
    const fetchMock = createFetchMock(() => jsonResponse({}));
    const adapter = createAdapter({ fetch: fetchMock });

    await expect(
      adapter.sendMessage(makeSendInput())
    ).rejects.toBeInstanceOf(ProviderSendError);
  });
});

describe("InstagramMessagingAdapter webhooks", () => {
  it("verifies X-Hub-Signature-256 and the GET subscription challenge", async () => {
    const rawBody = JSON.stringify({ object: "instagram", entry: [] });
    const adapter = createAdapter();

    await expect(
      adapter.verifyWebhook({
        headers: { "x-hub-signature-256": sign(rawBody) },
        rawBody,
      })
    ).resolves.toBe(true);

    await expect(
      adapter.verifyWebhook({
        headers: { "X-Hub-Signature-256": sign(rawBody, "wrong-secret") },
        rawBody,
      })
    ).resolves.toBe(false);

    await expect(
      adapter.verifyWebhook({ headers: {}, rawBody })
    ).resolves.toBe(false);

    await expect(
      adapter.verifyWebhook({
        headers: { "x-hub-signature-256": "sha256=not-a-hex-digest" },
        rawBody,
      })
    ).resolves.toBe(false);

    expect(
      adapter.verifySubscription({
        "hub.mode": "subscribe",
        "hub.verify_token": VERIFY_TOKEN,
        "hub.challenge": "challenge-123",
      })
    ).toBe("challenge-123");

    expect(
      adapter.verifySubscription({
        "hub.mode": "subscribe",
        "hub.verify_token": "wrong-token",
        "hub.challenge": "challenge-123",
      })
    ).toBeNull();
  });

  it("parses inbound messages, attachments, unsupported content and seen receipts", async () => {
    const timestamp = Date.parse("2026-12-07T09:00:00.000Z");
    const payload = {
      object: "instagram",
      entry: [
        {
          id: "ig-account-1",
          time: timestamp,
          messaging: [
            {
              sender: { id: "igsid-1" },
              recipient: { id: "ig-account-1" },
              timestamp,
              message: { mid: "mid-1", text: "Xin chào" },
            },
            {
              sender: { id: "igsid-2" },
              recipient: { id: "ig-account-1" },
              timestamp: timestamp + 1000,
              message: {
                mid: "mid-2",
                attachments: [
                  {
                    type: "image",
                    payload: {
                      url: "https://cdn.example.com/pic.png",
                      title: "Ảnh",
                    },
                  },
                ],
              },
            },
            {
              sender: { id: "igsid-3" },
              recipient: { id: "ig-account-1" },
              timestamp: timestamp + 2000,
              message: { mid: "mid-3", is_unsupported: true },
            },
            {
              sender: { id: "igsid-1" },
              recipient: { id: "ig-account-1" },
              timestamp: timestamp + 3000,
              read: { mid: "mid-out-1" },
            },
            {
              sender: { id: "ig-account-1" },
              recipient: { id: "igsid-1" },
              timestamp: timestamp + 4000,
              message: { mid: "mid-echo", text: "Echo", is_echo: true },
            },
            {
              sender: { id: "igsid-1" },
              recipient: { id: "ig-account-1" },
              timestamp: timestamp + 5000,
              message: { mid: "mid-deleted", is_deleted: true },
            },
            {
              sender: { id: "igsid-1" },
              recipient: { id: "ig-account-1" },
              timestamp: timestamp + 6000,
              message: { mid: "mid-self", text: "Self", is_self: true },
            },
            {
              sender: { id: "ig-account-1" },
              recipient: { id: "igsid-1" },
              timestamp: timestamp + 7000,
              message: { mid: "mid-admin", admin_text: "Handoff context" },
            },
          ],
        },
      ],
    };

    const rawBody = JSON.stringify(payload);
    const events = await createAdapter().parseWebhook({
      headers: { "x-hub-signature-256": sign(rawBody) },
      rawBody,
    });

    expect(events).toHaveLength(4);

    expect(events[0]).toMatchObject({
      provider: "instagram",
      externalEventId: "mid-1",
      kind: "inbound_message",
      occurredAt: new Date(timestamp).toISOString(),
      inboundMessage: {
        externalAccountId: "ig-account-1",
        externalConversationId: "igsid-1",
        externalContactId: "igsid-1",
        contactName: "Khách Instagram",
        externalMessageId: "mid-1",
        content: "Xin chào",
        messageType: "text",
        mediaUrl: null,
      },
    });

    expect(events[1]).toMatchObject({
      externalEventId: "mid-2",
      kind: "inbound_message",
      inboundMessage: {
        externalConversationId: "igsid-2",
        content: "Ảnh",
        messageType: "image",
        mediaUrl: "https://cdn.example.com/pic.png",
      },
    });

    expect(events[2]).toMatchObject({
      externalEventId: "mid-3",
      kind: "inbound_message",
      inboundMessage: {
        content: "Tin nhắn không được hỗ trợ",
        messageType: "unsupported",
        mediaUrl: null,
      },
    });

    expect(events[3]).toMatchObject({
      externalEventId: "read:mid-out-1",
      kind: "message_status",
      statusUpdate: {
        externalMessageId: "mid-out-1",
        status: "read",
      },
    });
  });

  it("rejects invalid signatures, malformed JSON and non-Instagram objects", async () => {
    const adapter = createAdapter();
    const validPayload = JSON.stringify({ object: "instagram", entry: [] });

    await expect(
      adapter.parseWebhook({ headers: {}, rawBody: validPayload })
    ).rejects.toBeInstanceOf(ValidationError);

    const malformed = "{";
    await expect(
      adapter.parseWebhook({
        headers: { "x-hub-signature-256": sign(malformed) },
        rawBody: malformed,
      })
    ).rejects.toBeInstanceOf(ValidationError);

    const pagePayload = JSON.stringify({ object: "page", entry: [] });
    await expect(
      adapter.parseWebhook({
        headers: { "x-hub-signature-256": sign(pagePayload) },
        rawBody: pagePayload,
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
