"use client";

type BadgeTone = "green" | "red" | "amber" | "blue";

const BADGE_STYLE: Record<BadgeTone, string> = {
  green:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
  red: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400",
  amber:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
  blue: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400",
};

const VISA_TYPES = [
  { code: "C-3", desc: "Visa ngắn hạn (dưới 90 ngày)" },
  { code: "D-2", desc: "Du học" },
  { code: "D-4", desc: "Đào tạo" },
  { code: "E-7 / E-8 / E-9 / E-10", desc: "Lao động" },
  { code: "F-6", desc: "Visa kết hôn" },
  { code: "F-2", desc: "Cư trú dài hạn" },
  { code: "F-5", desc: "Thường trú nhân" },
  { code: "D-8", desc: "Visa đầu tư" },
  { code: "G-1", desc: "Cư trú đặc biệt (khám bệnh)" },
];

interface Rule {
  badge: string;
  tone: BadgeTone;
  content: React.ReactNode;
}

const REGISTRATION_RULES: Rule[] = [
  {
    badge: "KHÔNG WIFI",
    tone: "red",
    content: (
      <>
        <strong>F1–5 · visa thăm thân</strong> — không đăng ký WiFi được.
      </>
    ),
  },
  {
    badge: "KHÔNG SIM LG",
    tone: "red",
    content: (
      <>
        <strong>E10</strong> — không đăng ký SIM LG được.
      </>
    ),
  },
  {
    badge: "CHỈ 1 NĂM",
    tone: "amber",
    content: (
      <>
        <strong>D10 trên 6 tháng</strong> — chỉ đăng ký WiFi 1 năm (không tặng
        tiền, không đăng ký WiFi 3 năm).
      </>
    ),
  },
  {
    badge: "3–6 THÁNG",
    tone: "amber",
    content: (
      <>
        Visa từ <strong>3 – 6 tháng</strong> — chỉ lắp được{" "}
        <strong>SK 3 năm</strong> và <strong>KT 1 năm</strong> (KT 1 năm chỉ
        lắp trong Seoul).
      </>
    ),
  },
  {
    badge: "D2",
    tone: "blue",
    content: (
      <>
        <strong>D2 trên 6 tháng</strong> — có thể lắp được LG (visa loại khác
        cần 1 năm).
      </>
    ),
  },
  {
    badge: "WIFI 3 NĂM",
    tone: "green",
    content: (
      <>
        <strong>D4, D2</strong> — có thể tư vấn gói WiFi 3 năm.
      </>
    ),
  },
  {
    badge: "WIFI 3 NĂM",
    tone: "green",
    content: (
      <>
        <strong>E7, F2, F5, F6</strong> — có thể tư vấn gói WiFi 3 năm.
      </>
    ),
  },
  {
    badge: "KHÔNG 3 NĂM",
    tone: "red",
    content: (
      <>
        <strong>E9, D10</strong> — tuyệt đối không tư vấn gói 3 năm, chỉ tư vấn
        gói 1 năm. Nhấn mạnh ưu điểm: dễ dàng hủy khi cần, không lo mất phí
        phạt.
      </>
    ),
  },
  {
    badge: "GIẢM 10K",
    tone: "amber",
    content: (
      <>
        <strong>Wifi LG, SK – visa dưới 1 năm</strong> — giảm 10.000 KRW tiền
        tặng: ví dụ 170k → 160k (visa dưới 12 tháng).
      </>
    ),
  },
];

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/50 shadow-sm overflow-hidden">
      <header className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/70 dark:bg-zinc-800/40">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
          {title}
        </h2>
        {subtitle && (
          <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
            {subtitle}
          </span>
        )}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

function Badge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide ${BADGE_STYLE[tone]}`}
    >
      {children}
    </span>
  );
}

export default function NotesWorkspace() {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-zinc-50/30 dark:bg-zinc-900/10">
      <div className="max-w-5xl mx-auto p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">
              Lưu ý nhanh — Visa · WiFi · SIM
            </h1>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              Quy tắc đăng ký và ưu đãi cần nhớ khi tư vấn khách.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge tone="green">Được tư vấn</Badge>
            <Badge tone="amber">Hạn chế</Badge>
            <Badge tone="red">Không</Badge>
          </div>
        </div>

        <Section title="Phân loại Visa khách hàng">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
            {VISA_TYPES.map((visa) => (
              <div
                key={visa.code}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/60 dark:bg-zinc-900/40"
              >
                <span className="shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#1677FF]/10 text-[#1677FF] dark:bg-[#00D9FF]/10 dark:text-[#00D9FF]">
                  {visa.code}
                </span>
                <span className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  {visa.desc}
                </span>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="Quy tắc đăng ký WiFi / SIM theo Visa"
          subtitle={`${REGISTRATION_RULES.length} quy tắc`}
        >
          <div className="space-y-1.5">
            {REGISTRATION_RULES.map((rule, index) => (
              <div
                key={index}
                className="flex items-start gap-2 px-2.5 py-2 rounded-lg border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/40 dark:bg-zinc-900/30"
              >
                <Badge tone={rule.tone}>{rule.badge}</Badge>
                <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {rule.content}
                </p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Liên kết SIM + WiFi" subtitle="Khách gọi 106">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div className="rounded-lg border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/40 dark:bg-zinc-900/30 p-2.5">
              <div className="flex items-center gap-1.5 mb-1.5">
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400">
                  LG
                </span>
                <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                  WIFI + SIM LG gốc
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                Giảm <strong>5.500 KRW</strong> cước WiFi:{" "}
                <strong>22.000 → 16.500</strong>
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/40 dark:bg-zinc-900/30 p-2.5">
              <div className="flex items-center gap-1.5 mb-1.5">
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#1677FF]/10 text-[#1677FF] dark:bg-[#00D9FF]/10 dark:text-[#00D9FF]">
                  SK
                </span>
                <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                  WIFI + SIM SK gốc
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                SIM giảm <strong>3.500 KRW</strong> + WiFi giảm{" "}
                <strong>4.400 KRW</strong>
              </p>
            </div>
          </div>
        </Section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Section title="Mẹo tăng khách hàng">
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                <span className="mt-0.5 shrink-0 w-1.5 h-1.5 rounded-full bg-[#1677FF] dark:bg-[#00D9FF]" />
                Khi khách đăng ký WiFi, hỏi khách đang dùng SIM gì và đã dùng bao
                lâu.
              </li>
              <li className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                <span className="mt-0.5 shrink-0 w-1.5 h-1.5 rounded-full bg-[#1677FF] dark:bg-[#00D9FF]" />
                Hướng dẫn khách chụp tin nhắn <strong>114</strong> để kiểm tra và
                kết hợp SIM với WiFi.
              </li>
              <li className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                <span className="mt-0.5 shrink-0 w-1.5 h-1.5 rounded-full bg-[#1677FF] dark:bg-[#00D9FF]" />
                Liên kết SIM + WiFi: khách gọi <strong>106</strong>.
              </li>
            </ul>
          </Section>

          <Section title="Lưu ý thao tác">
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                <span className="mt-0.5 shrink-0 w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span>
                  <strong>Hủy đăng ký WiFi:</strong> lấy thông tin như khi đăng ký
                  WiFi.
                </span>
              </li>
              <li className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                <span className="mt-0.5 shrink-0 w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span>
                  <strong>Làm SIM:</strong> nhớ thấy{" "}
                  <strong>3 số ở ngân hàng</strong> (bước số 5 trong hình).
                </span>
              </li>
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
