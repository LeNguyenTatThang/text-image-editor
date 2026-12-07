import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  FacebookMessengerAdapter,
  type FacebookMessengerAdapterOptions,
} from "@/lib/social-inbox/channels/adapters/facebook-messenger.adapter";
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
  overrides: Partial<FacebookMessengerAdapterOptions> = {}
): FacebookMessengerAdapter {
  return new FacebookMessengerAdapter({
    appSecret: APP_SECRET,
    verifyToken: VERIFY_TOKEN,
    getAccessToken: () => "page-token",
    now: fixedNow,
    ...overrides,
  });
}

function makeSendInput(
  overrides: Partial<SendMessageInput> = {}
): SendMessageInput {
  return {
    channelAccount: makeChannelAccount(),
    externalConversationId: "psid-1",
    externalRecipientId: "psid-1",
    content: "Hello",
    messageType: "text",
    ...overrides,
  };
}

describe("FacebookMessengerAdapter send", () => {
  it("sends a text message through the official Graph Send endpoint", async () => {
    const fetchMock = createFetchMock(() =>
      jsonResponse({ recipient_id: "psid-1", message_id: "mid-out-1" })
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
    expect(url).toBe("https://graph.facebook.com/v27.0/page-1/messages");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({
      "Content-Type": "application/json",
      Authorization: "Bearer page-token",
    });
    expect(JSON.parse(init?.body as string)).toEqual({
      recipient: { id: "psid-1" },
      messaging_type: "RESPONSE",
      message: { text: "Hello" },
    });
  });

  it("sends image attachments and validates media messages", async () => {
    const fetchMock = createFetchMock(() =>
      jsonResponse({ message_id: "mid-image" })
    );
    const adapter = createAdapter({ fetch: fetchMock });

    const result = await adapter.sendMessage(
      makeSendInput({
        messageType: "image",
        mediaUrl: "https://cdn.example.com/image.png",
        content: "Ảnh",
      })
    );

    expect(result.externalMessageId).toBe("mid-image");
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toMatchObject(
      {
        message: {
          attachment: {
            type: "image",
            payload: { url: "https://cdn.example.com/image.png" },
          },
        },
      }
    );

    await expect(
      adapter.sendMessage(makeSendInput({ messageType: "file" }))
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      adapter.sendMessage(makeSendInput({ messageType: "unsupported" }))
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects empty text and mismatched providers", async () => {
    const adapter = createAdapter();

    await expect(
      adapter.sendMessage(makeSendInput({ content: "   " }))
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      adapter.sendMessage(
        makeSendInput({
          channelAccount: makeChannelAccount({ provider: "instagram" }),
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
});

describe("FacebookMessengerAdapter webhooks", () => {
  it("verifies X-Hub-Signature-256 case-insensitively", async () => {
    const rawBody = JSON.stringify({ object: "page", entry: [] });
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
  });

  it("handles the GET subscription challenge", () => {
    const adapter = createAdapter();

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

    expect(
      adapter.verifySubscription({
        "hub.mode": "unsubscribe",
        "hub.verify_token": VERIFY_TOKEN,
        "hub.challenge": "challenge-123",
      })
    ).toBeNull();

    expect(adapter.verifySubscription({})).toBeNull();
  });

  it("parses inbound text and attachment messages", async () => {
    const timestamp = Date.parse("2026-12-07T09:00:00.000Z");
    const payload = {
      object: "page",
      entry: [
        {
          id: "page-1",
          time: timestamp,
          messaging: [
            {
              sender: { id: "psid-1" },
              recipient: { id: "page-1" },
              timestamp,
              message: { mid: "mid-1", text: "Xin chào" },
            },
            {
              sender: { id: "psid-2" },
              recipient: { id: "page-1" },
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
              sender: { id: "page-1" },
              recipient: { id: "psid-1" },
              timestamp: timestamp + 2000,
              message: { mid: "mid-echo", text: "Echo", is_echo: true },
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

    expect(events).toHaveLength(2);

    expect(events[0]).toMatchObject({
      provider: "facebook",
      externalEventId: "mid-1",
      kind: "inbound_message",
      occurredAt: new Date(timestamp).toISOString(),
      inboundMessage: {
        externalAccountId: "page-1",
        externalConversationId: "psid-1",
        externalContactId: "psid-1",
        contactName: "Khách Messenger",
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
        externalConversationId: "psid-2",
        content: "Ảnh",
        messageType: "image",
        mediaUrl: "https://cdn.example.com/pic.png",
      },
    });
  });

  it("parses delivery receipts into status updates", async () => {
    const timestamp = Date.parse("2026-12-07T09:05:00.000Z");
    const payload = {
      object: "page",
      entry: [
        {
          id: "page-1",
          time: timestamp,
          messaging: [
            {
              sender: { id: "psid-1" },
              recipient: { id: "page-1" },
              timestamp,
              delivery: {
                mids: ["mid-out-1", "mid-out-2"],
                watermark: timestamp,
              },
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

    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      externalEventId: "delivery:mid-out-1",
      kind: "message_status",
      statusUpdate: {
        externalMessageId: "mid-out-1",
        status: "delivered",
      },
    });
    expect(events[1]).toMatchObject({
      externalEventId: "delivery:mid-out-2",
      kind: "message_status",
      statusUpdate: {
        externalMessageId: "mid-out-2",
        status: "delivered",
      },
    });
  });

  it("rejects invalid signatures, malformed JSON and non-page objects", async () => {
    const adapter = createAdapter();
    const validPayload = JSON.stringify({ object: "page", entry: [] });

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

    const instagramPayload = JSON.stringify({
      object: "instagram",
      entry: [],
    });
    await expect(
      adapter.parseWebhook({
        headers: { "x-hub-signature-256": sign(instagramPayload) },
        rawBody: instagramPayload,
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
