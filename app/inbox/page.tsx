import type { Metadata } from "next";
import InboxLayout from "@/components/social-inbox/InboxLayout";

export const metadata: Metadata = {
  title: "Social Inbox | Editor Text & Image",
  description:
    "Quản lý tin nhắn từ Facebook Messenger, Instagram và Zalo OA trên một giao diện.",
};

export default function InboxPage() {
  return <InboxLayout />;
}
