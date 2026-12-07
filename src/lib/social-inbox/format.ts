const TIME_ZONE = "Asia/Ho_Chi_Minh";

const clockFormatter = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: TIME_ZONE,
});

const dayMonthFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  timeZone: TIME_ZONE,
});

const fullDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  weekday: "long",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: TIME_ZONE,
});

function toDate(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatMessageTime(value: string): string {
  const date = toDate(value);
  if (!date) return "";
  return clockFormatter.format(date);
}

export function formatConversationTime(value: string): string {
  const date = toDate(value);
  if (!date) return "";

  const now = new Date();
  const sameDay = dayMonthFormatter.format(date) === dayMonthFormatter.format(now);

  return sameDay ? clockFormatter.format(date) : dayMonthFormatter.format(date);
}

export function formatDayDivider(value: string): string {
  const date = toDate(value);
  if (!date) return "";
  return fullDateFormatter.format(date);
}

export function formatDate(value: string): string {
  const date = toDate(value);
  if (!date) return "";
  return dateFormatter.format(date);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}
