import type { DocField, DocTemplate, DocValues } from "@/types/doc";

function f(
  key: string,
  label: string,
  line: string,
  placeholder: string,
  section?: string,
  def?: string,
  options?: string[],
  hidden?: boolean,
  editable?: boolean
): DocField {
  return { key, label, line, placeholder, section, default: def, options, hidden, editable };
}

export const BUILTIN_DOC_TEMPLATES: DocTemplate[] = [
  {
    id: "wifi3",
    name: "HỒ SƠ WIFI 3 NĂM",
    group: "wifi",
    note: "Hợp đồng 36 tháng",
    header: "이분 급해서 빠르게 진행부탁드립니다",
    sections: [
      { id: "customer", label: "Thông tin khách hàng", out: "고객정보:" },
      { id: "product", label: "Thông tin gói cước", out: "홈 상품정보" },
      { id: "fb", label: "Tên FB khách", out: "" },
    ],
    fields: [
      f("name", "Tên khách hàng", "- 고객명 : ", "Tên", "customer"),
      f("address", "Địa chỉ lắp (tầng/đợn/hò bắt buộc)", "- 설치주소(층/동/호 필수): ", "địa chỉ", "customer"),
      f("contact", "SĐT / Nhà mạng (bắt buộc)", "- 연락처/통신사(필수) : ", "số điện thoại + nhà mạng", "customer"),
      f("emergency", "SĐT khẩn khi vắng nhà", "- 부재 시 비상연락처 : ", "VD: 01098765432", "customer", "+070-4322-6887", undefined, true),
      f("storeContact", "Liên hệ điểm bán", "- 판매점 연락처 : ", "VD: 휴할매 야탑점/0105130999", "customer", "+070-4322-6887", undefined, true),
      f("account", "Tài khoản thanh toán", "-납부계좌 : ", "số Tài khoản thanh toán", "customer"),
      f("email", "Email", "- 이메일 : ", "gmail", "customer"),
      f("carrier", "Nhà mạng", "- 통신사 : ", "Chọn nhà mạng", "product", "SK", ["LG", "SK", "KT"]),
      f("plan", "Tên gói cước", "- 상품명 : ", "Chọn gói cước", "product", "500M + Wifi", [
        "100M + Wifi",
        "500M + Wifi",
        "1G + Wifi",
      ]),
      f("monthly", "Phí tháng", "- 월요금 : ", "ví dụ 23,100KW", "product"),
      f("voucher", "Mệnh giá voucher", "- 상품권 금액 : ", "VD: 100.000", "product", undefined, undefined, true),
      f("gift", "Công ty tặng quà", "- 사은품 지급 여부(자체지급/본사) : ", "Tự chi trả / Từ công ty", "product", undefined, undefined, true),
      f("etc", "Ghi chú khác", "-기타:", "VD: 급해서 빠른설치 희망", "product", "급해서 빠른설치 희망/오늘오후나 내일 오전에 원함", undefined, true),
      f("fbName", "Tên FB khách", "", "Nhập tên FB khách", "fb"),
    ],
    footer:
      '공란없이 작성 해주시고, 필요서류는 신분증 앞/뒷면 + 통장사본 첨부해주시면 됩니다." ({{fbName}})',
  },
  {
    id: "wifi1",
    name: "HỒ SƠ WIFI 1 NĂM",
    group: "wifi",
    note: "Giá ưu đãi năm đầu",
    header: "이분 급해서 빠르게 진행 부탁드립니다 . 링크 접수 완료입니다",
    sections: [
      { id: "customer", label: "Thông tin khách hàng", out: "" },
      { id: "plan", label: "Gói cước", out: "――――――――――――――" },
      { id: "fb", label: "Tên FB khách", out: "" },
    ],
    fields: [
      f("carrierOld", "Nhà mạng đang dùng", "★현재 사용중인 통신사 : ", "신규 / tên nhà mạng cũ", "customer", "신규"),
      f("name", "Tên khách hàng", "★고객명 : ", "Nhập tên khách hàng", "customer"),
      f("ssn", "CMND / CCCD (13 số)", "★주민번호 : ", "13 chữ số", "customer"),
      f("phone", "Số điện thoại", "★핸드폰번호 : ", "VD: 01012345678", "customer"),
      f("email", "Email", "★이메일: ", "Nhập email khách hàng", "customer"),
      f("address", "Địa chỉ lắp", "★설치주소 : ", "VD: Tầng 3 - Dong 12 - Ho 1203", "customer"),
      f("withdraw", "Tài khoản rút tiền (của khách)", "★출금계좌(본인명의) : ", "VD: 국민 123456-01-234567", "customer"),
      f("giftAccount", "Tài khoản nhận thưởng", "★현금사은품입금계좌(본인명의) : ", "Không có ghi 없음", "customer", "없음"),
      f("carrier", "Nhà mạng", "통신사 : ", "VD: SKB", "plan", "SKB"),
      f("plan", "Gói cước", "상품 : ", "Chọn gói cước", "plan", "1년약정 인터넷 500M", [
        "1년약정 인터넷 100M",
        "1년약정 인터넷 500M",
        "1년약정 인터넷 1G",
      ]),
      f("fee", "Phí tháng", "요금 : ", "VD: 31,900", "plan", "31,900", undefined, undefined, true),
      f("installFee", "Phí lắp đặt", "설치비(평일기준) : ", "Ngày lễ / cuối tuần giá khác", "plan", "36300원", undefined, undefined, true),
      f("gift", "Quà tặng", "사은품 : ", "VD: X", "plan", "X"),
      f("bundle", "Gói tích hợp", "결합: ", "VD: X", "plan", "X"),
      f("fbName", "Tên FB khách", "", "Nhập tên FB khách", "fb"),
    ],
    footer:
      "접수처에서 결합불가/개통후 대리점이나 본사로 결합요청\n약정 : 1년 (기간중 해지시 위약금발생) ({{fbName}})",
  },
  {
    id: "sk1703",
    name: "SK – 1703코드 / 개통요청",
    group: "sk",
    note: "Gửi lên phòng SK",
    header: "★1703코드 / 개통요청 양식★\n★요청사항 : ",
    sections: [{ id: "req", label: "Nội dung kích hoạt", out: "" }],
    fields: [
      f("type", "Loại kích hoạt (nhà mạng cũ)", "1. 개통유형(전사업자) : ", "Nhập nhà mạng cũ (MNP) / 신규", "req"),
      f("name", "Tên khách hàng", "2. 고객명 : ", "Nhập tên khách hàng", "req"),
      f("ssn", "CMND / CCCD (13 số)", "3. 주민번호(13자리) : ", "13 chữ số", "req"),
      f("phone", "Số điện thoại", "4. 개통번호 : ", "VD: 01012345678", "req"),
      f("sim", "Mã SIM / trả sau", "5. 유심일련번호/선후납선택 : ", "VD: 8982... / 후납", "req"),
      f("plan", "Gói cước + ưu đãi", "6. 요금제/★혜택필수: ", "VD: 5G 55.000 + ưu đãi", "req"),
      f("contract", "Hợp đồng", "7. 선약12 or 24 : ", "VD: 선약12 / 선약24", "req", "선약12"),
      f("service", "Dịch vụ gia tăng", "8. 부가서비스 : ", "VD: 국제전화 발신금지", "req", "국제전화 발신금지"),
      f("memo", "Ghi chú (1안/2안/4안/7안)", "9. 메모 (1안/2안/4안/7안) : ", "Chỉ người nước ngoài", "req"),
      f("welfare", "Ghi chú (福利)", "9. 비고(복지) : ", "Không bắt buộc", "req"),
      f("seller", "Tên / SĐT người bán", "10. 판매자 성함/연락처 : ", "VD: 휴할매 야탑점/0105130999", "req", "휴할매 야탑점/0105130999"),
    ],
  },
  {
    id: "kt",
    name: "MẪU KT – 중고KT",
    group: "kt",
    note: "Kích hoạt KT",
    header: "■ 개통채널 : 중고KT",
    sections: [{ id: "kt", label: "Thông tin kích hoạt", out: "" }],
    fields: [
      f("date", "Ngày giờ kích hoạt", "□ 개통일시 : ", "VD: 2026.12.02 14:00", "kt"),
      f("name", "Tên khách hàng", "□ 고객명 : ", "Nhập tên khách hàng", "kt"),
      f("birth", "Ngày tháng năm sinh", "□ 생년월일 : ", "VD: 1990.05.12", "kt"),
      f("phone", "Số muốn kích hoạt", "□ 개통번호 : ", "VD: 01012345678", "kt"),
      f("type", "Mới / chuyển số", "□ 신규/번호이동 : ", "sim mới ghi 신규 / giữ số ghi 번호이동", "kt"),
      f("oldCarrier", "Nhà mạng cũ", "□ 기존통신사 : ", "VD: SKT / LGU+", "kt"),
      f("last4", "4 số cuối mong muốn", "□ 희망번호 뒷4자리 : ", "Chỉ sim mới", "kt"),
      f("plan", "Gói cước", "□ 요금제 : ", "VD: 55.000", "kt"),
      f("memo", "Ghi chú (기본/1안)", "□ 메모 (기본/1안) : ", "Chỉ người nước ngoài", "kt"),
      f("sim", "Mã SIM / số liên quan", "□ 유심모델명/일련번호 : ", "VD: 8982...", "kt"),
      f("simFee", "Phí SIM", "□ 유심비용(비구매/후납) : ", "VD: 후납", "kt", "후납", undefined, undefined, true),
      f("welfare", "Ưu đãi phúc lợi", "□ 복지할인 : ", "Không bắt buộc", "kt"),
      f("bundle", "Kết hợp gia đình/bạn bè", "□ 가족/친구 결합 여부 : ", "Có / Không", "kt"),
      f("contract", "Hợp đồng", "□ 선택약정 : ", "VD: 12개월 선택약정", "kt", "12개월 선택약정"),
      f("storeContact", "Liên hệ điểm bán", "□ 판매점 연락처 : ", "VD: 휴할매 야탑점/0105130999", "kt", "휴할매 야탑점/0105130999"),
    ],
  },
  {
    id: "lg",
    name: "MẪU LG – 접수양식",
    group: "lg",
    note: "Tiếp nhận LG",
    header: "■ LG 접수양식",
    sections: [{ id: "lg", label: "Thông tin tiếp nhận", out: "" }],
    fields: [
      f("store", "Tên điểm bán", "판매점명: ", "VD: MCC", "lg", "MCC"),
      f("channel", "Kênh tiếp nhận", "✔접수채널 : ", "VD: 온라인", "lg", "온라인"),
      f("type", "Loại kích hoạt", "✔개통유형: ", "mnp / 신규", "lg", "mnp", undefined, undefined, true),
      f("name", "Tên khách hàng", "✔고객명: ", "Nhập tên khách hàng", "lg"),
      f("phone", "SĐT muốn đăng ký", "✔희망번호: ", "VD: 01012345678", "lg"),
      f("oldCarrier", "Nhà mạng cũ", "✔이전통신사: ", "VD: SKT / KT", "lg"),
      f("ssn", "Số CMND / CCCD", "✔등록증번호 : ", "Số giấy tờ", "lg"),
      f("sim", "Mã SIM", "✔유심모델/번호 : ", "VD: 8982...", "lg"),
      f("simFee", "Phí SIM (trả trước/trả sau)", "✔유심비 선납/후납 : ", "VD: 선납 / 후납", "lg", "선납", undefined, undefined, true),
      f("plan", "Gói cước", "✔요금제 : ", "VD: 55.000", "lg"),
      f("promo", "Giá khuyến mãi", "✔프로모션할인금액: ", "VD: 20.000", "lg"),
      f("visa", "Visa", "✔비자: ", "Không bắt buộc", "lg"),
      f("issued", "Ngày cấp", "✔발급일자: ", "VD: 2024.01.15", "lg"),
      f("bank", "Ngân hàng", "✔은행명: ", "VD: 국민은행", "lg"),
      f("account", "Số tài khoản", "✔계좌번호: ", "VD: 123456-01-234567", "lg"),
      f("address", "Địa chỉ", "✔주소: ", "Nhập địa chỉ", "lg"),
      f("contract", "Thời hạn hợp đồng", "✔약정 : ", "VD: 12개월 선택약정", "lg", "12개월 선택약정"),
    ],
  },
];

export function autoLine(label: string): string {
  const trimmed = label.replace(/\s+$/, "");
  if (/[:：]$/.test(trimmed)) return `${trimmed} `;
  return `${trimmed} : `;
}

export function fieldOutputLine(field: DocField): string {
  return field.line ?? autoLine(field.label);
}

export function isConstField(field: DocField): boolean {
  return (
    field.default !== undefined &&
    (!field.options || field.options.length === 0) &&
    !field.editable
  );
}

export function initialValues(template: DocTemplate): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of template.fields) {
    values[field.key] = field.default ?? "";
  }
  return values;
}

export function mergeValues(
  template: DocTemplate,
  saved?: Record<string, string>
): Record<string, string> {
  const base = initialValues(template);
  if (saved) {
    for (const field of template.fields) {
      if (isConstField(field)) continue;
      if (field.key in saved) base[field.key] = saved[field.key];
    }
  }
  for (const field of template.fields) {
    if (!field.options || field.options.length === 0) continue;
    if (field.options.includes(base[field.key])) continue;
    base[field.key] =
      field.default && field.options.includes(field.default)
        ? field.default
        : field.options[0];
  }
  return base;
}

export function substituteDocTokens(
  text: string,
  values: Record<string, string>
): string {
  return text
    .replace(/\{\{(\w+)\}\}/g, (_, key: string) => (values[key] ?? "").trim())
    .replace(/\s\(\)/g, "");
}

export function renderTemplate(
  template: DocTemplate,
  values: Record<string, string>
): string {
  const lines: string[] = [];
  if (template.header) lines.push(template.header);

  const emitField = (field: DocField) => {
    const line = fieldOutputLine(field);
    if (!line) return;
    lines.push(line + (values[field.key] ?? ""));
  };

  for (const field of template.fields) {
    if (!field.section) emitField(field);
  }

  for (const section of template.sections ?? []) {
    if (section.out) lines.push(section.out);
    for (const field of template.fields) {
      if (field.section !== section.id) continue;
      emitField(field);
    }
  }

  if (template.footer) lines.push(template.footer);
  return substituteDocTokens(lines.join("\n"), values);
}

export function countEmptyFields(
  template: DocTemplate,
  values: Record<string, string>
): number {
  return template.fields.filter(
    (field) => !field.hidden && !(values[field.key] ?? "").trim()
  ).length;
}

export function allTemplates(
  custom: DocTemplate[] = []
): DocTemplate[] {
  return [...BUILTIN_DOC_TEMPLATES, ...custom];
}

export function findTemplate(
  id: string | undefined,
  custom: DocTemplate[] = []
): DocTemplate | undefined {
  if (!id) return undefined;
  return allTemplates(custom).find((template) => template.id === id);
}

export function valuesOf(
  values: DocValues,
  template: DocTemplate
): Record<string, string> {
  return mergeValues(template, values[template.id]);
}
