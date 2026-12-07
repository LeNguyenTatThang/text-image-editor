import type { Metadata } from "next";
import AccountsLayout from "@/components/social-inbox/AccountsLayout";

export const metadata: Metadata = {
  title: "Tài khoản kênh | Social Inbox",
  description:
    "Quản lý trạng thái kết nối demo cho Facebook Messenger, Instagram và Zalo OA.",
};

export default function InboxAccountsPage() {
  return <AccountsLayout />;
}
