import { describe, it, expect, beforeEach } from "vitest";
import {
  BUILTIN_DOC_TEMPLATES,
  allTemplates,
  autoLine,
  countEmptyFields,
  fieldOutputLine,
  findTemplate,
  initialValues,
  isConstField,
  mergeValues,
  renderTemplate,
} from "@/lib/doc-templates";
import {
  clearDocValues,
  loadCustomTemplates,
  loadDocUi,
  loadDocValues,
  saveCustomTemplates,
  saveDocUi,
  saveDocValues,
} from "@/lib/doc-storage";
import type { DocTemplate } from "@/types/doc";

describe("doc-templates", () => {
  it("has unique built-in ids", () => {
    const ids = BUILTIN_DOC_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has unique field keys per template", () => {
    for (const template of BUILTIN_DOC_TEMPLATES) {
      const keys = template.fields.map((f) => f.key);
      expect(new Set(keys).size, template.id).toBe(keys.length);
    }
  });

  it("every built-in field has label and placeholder", () => {
    for (const template of BUILTIN_DOC_TEMPLATES) {
      for (const field of template.fields) {
        expect(field.label.length, `${template.id}.${field.key}`).toBeGreaterThan(0);
        expect(field.placeholder.length, `${template.id}.${field.key}`).toBeGreaterThan(0);
      }
    }
  });

  it("includes the five requested templates", () => {
    const names = BUILTIN_DOC_TEMPLATES.map((t) => t.name);
    expect(names).toContain("HỒ SƠ WIFI 3 NĂM");
    expect(names).toContain("HỒ SƠ WIFI 1 NĂM");
    expect(BUILTIN_DOC_TEMPLATES.filter((t) => t.group === "wifi")).toHaveLength(2);
    expect(BUILTIN_DOC_TEMPLATES.find((t) => t.group === "sk")).toBeDefined();
    expect(BUILTIN_DOC_TEMPLATES.find((t) => t.group === "kt")).toBeDefined();
    expect(BUILTIN_DOC_TEMPLATES.find((t) => t.group === "lg")).toBeDefined();
  });

  it("renders header, section titles, fields and footer", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi3")!;
    const values = initialValues(template);
    values.name = "김철수";
    values.carrier = "SKB";

    const text = renderTemplate(template, values);
    expect(text.startsWith("이분 급해서 빠르게 진행부탁드립니다")).toBe(true);
    expect(text).not.toContain("HỒ SƠ WIFI 3 NĂM");
    expect(text).not.toContain("――――――――――――――");
    expect(text).toContain("고객정보:");
    expect(text).toContain("홈 상품정보");
    expect(text).toContain("- 고객명 : 김철수");
    expect(text).toContain("- 통신사 : SKB");
    expect(text).toContain("공란없이 작성 해주시고");
    expect(text).not.toContain("{{fbName}}");
  });

  it("renders wifi1 with divider between sections", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi1")!;
    const text = renderTemplate(template, initialValues(template));
    expect(text.startsWith("이분 급해서 빠르게 진행 부탁드립니다")).toBe(true);
    expect(text).not.toContain("HỒ SƠ WIFI 1 NĂM");
    expect(text).toContain("――――――――――――――");
    expect(text).toContain("★고객명 : ");
    expect(text).toContain("요금 : 31,900");
    expect(text).toContain("상품 : 1년약정 인터넷 500M");
    expect(text).toContain("설치비(평일기준) : 36300원");
    expect(text).toContain("약정 : 1년 (기간중 해지시 위약금발생)");
  });

  it("counts empty fields but treats defaults as filled", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi3")!;
    const values = initialValues(template);
    expect(countEmptyFields(template, values)).toBeGreaterThan(0);

    for (const field of template.fields) values[field.key] = "x";
    expect(countEmptyFields(template, values)).toBe(0);
  });

  it("wifi3 keeps Vietnamese placeholders and stored contacts", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi3")!;
    const byKey = Object.fromEntries(template.fields.map((f) => [f.key, f]));

    expect(byKey.name.placeholder).toBe("Tên");
    expect(byKey.address.placeholder).toBe("địa chỉ");
    expect(byKey.contact.placeholder).toBe("số điện thoại + nhà mạng");
    expect(byKey.account.placeholder).toBe("số Tài khoản thanh toán");
    expect(byKey.email.placeholder).toBe("gmail");
    expect(byKey.monthly.placeholder).toBe("ví dụ 23,100KW");
    expect(byKey.monthly.default).toBeUndefined();
    expect(byKey.emergency.default).toBe("+070-4322-6887");
    expect(byKey.storeContact.default).toBe("+070-4322-6887");
    expect(byKey.etc.default).toBe(
      "급해서 빠른설치 희망/오늘오후나 내일 오전에 원함"
    );
    expect(template.footer).toContain("공란없이 작성");
  });

  it("mergeValues prefers saved values over defaults", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi3")!;
    const merged = mergeValues(template, { carrier: "KT", name: "홍길동" });
    expect(merged.carrier).toBe("KT");
    expect(merged.name).toBe("홍길동");
    expect(merged.plan).toBe("500M + Wifi");
  });

  it("normalizes select values that are not in options", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi3")!;
    const carrierField = template.fields.find((f) => f.key === "carrier")!;
    const planField = template.fields.find((f) => f.key === "plan")!;

    expect(carrierField.options).toEqual(["LG", "SK", "KT"]);
    expect(planField.options).toEqual(["100M + Wifi", "500M + Wifi", "1G + Wifi"]);

    expect(mergeValues(template, { carrier: "SKB" }).carrier).toBe("SK");
    expect(mergeValues(template, { carrier: "" }).carrier).toBe("SK");
    expect(mergeValues(template, { plan: "2G" }).plan).toBe("500M + Wifi");
    expect(mergeValues(template, { carrier: "LG" }).carrier).toBe("LG");
  });

  it("treats fields with defaults as constants (no editing)", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi3")!;
    const byKey = Object.fromEntries(template.fields.map((f) => [f.key, f]));

    expect(isConstField(byKey.emergency)).toBe(true);
    expect(isConstField(byKey.storeContact)).toBe(true);
    expect(isConstField(byKey.etc)).toBe(true);
    expect(isConstField(byKey.carrier)).toBe(false);
    expect(isConstField(byKey.plan)).toBe(false);
    expect(isConstField(byKey.name)).toBe(false);
    expect(isConstField(byKey.monthly)).toBe(false);

    const merged = mergeValues(template, {
      emergency: "01011112222",
      storeContact: "sai",
      monthly: "99.999KW",
      carrier: "LG",
    });
    expect(merged.emergency).toBe("+070-4322-6887");
    expect(merged.storeContact).toBe("+070-4322-6887");
    expect(merged.monthly).toBe("99.999KW");
    expect(merged.carrier).toBe("LG");
  });

  it("keeps fixed contact lines out of the form but in the output", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi3")!;
    const byKey = Object.fromEntries(template.fields.map((f) => [f.key, f]));

    expect(byKey.emergency.hidden).toBe(true);
    expect(byKey.storeContact.hidden).toBe(true);
    expect(byKey.name.hidden).toBeUndefined();

    expect(byKey.voucher.hidden).toBe(true);
    expect(byKey.gift.hidden).toBe(true);
    expect(byKey.etc.hidden).toBe(true);

    const text = renderTemplate(template, initialValues(template));
    expect(text).toContain("- 부재 시 비상연락처 : +070-4322-6887");
    expect(text).toContain("- 판매점 연락처 : +070-4322-6887");
    expect(text).toContain("- 상품권 금액 : ");
    expect(text).toContain("- 사은품 지급 여부(자체지급/본사) : ");
    expect(text).toContain(
      "-기타:급해서 빠른설치 희망/오늘오후나 내일 오전에 원함"
    );
    expect(text).toContain("공란없이 작성 해주시고");

    const values = initialValues(template);
    values.emergency = "";
    expect(countEmptyFields(template, values)).toBe(
      countEmptyFields(template, initialValues(template))
    );
  });

  it("wifi1 uses plan select and editable prices", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi1")!;
    const byKey = Object.fromEntries(template.fields.map((f) => [f.key, f]));

    expect(byKey.plan.options).toEqual([
      "1년약정 인터넷 100M",
      "1년약정 인터넷 500M",
      "1년약정 인터넷 1G",
    ]);
    expect(isConstField(byKey.plan)).toBe(false);

    expect(isConstField(byKey.fee)).toBe(false);
    expect(byKey.fee.default).toBe("31,900");
    expect(isConstField(byKey.installFee)).toBe(false);
    expect(byKey.installFee.default).toBe("36300원");

    expect(isConstField(byKey.carrier)).toBe(true);
    expect(isConstField(byKey.gift)).toBe(true);
    expect(isConstField(byKey.bundle)).toBe(true);
    expect(isConstField(byKey.giftAccount)).toBe(true);
  });

  it("hides fixed fields but keeps editable prefills on kt/lg", () => {
    const kt = findTemplate("kt")!;
    const ktByKey = Object.fromEntries(kt.fields.map((f) => [f.key, f]));
    expect(isConstField(ktByKey.contract)).toBe(true);
    expect(isConstField(ktByKey.storeContact)).toBe(true);
    expect(isConstField(ktByKey.simFee)).toBe(false);
    expect(ktByKey.simFee.default).toBe("후납");

    const lg = findTemplate("lg")!;
    const lgByKey = Object.fromEntries(lg.fields.map((f) => [f.key, f]));
    expect(isConstField(lgByKey.store)).toBe(true);
    expect(isConstField(lgByKey.channel)).toBe(true);
    expect(isConstField(lgByKey.type)).toBe(false);
    expect(isConstField(lgByKey.simFee)).toBe(false);
  });

  it("appends FB name input at the end of wifi1 and wifi3", () => {
    for (const id of ["wifi1", "wifi3"]) {
      const template = findTemplate(id)!;
      const fb = template.fields.find((f) => f.key === "fbName");
      expect(fb, id).toBeDefined();
      expect(fb!.section, id).toBe("fb");
      expect(fb!.line, id).toBe("");
      expect(template.sections?.some((s) => s.id === "fb"), id).toBe(true);
      expect(template.footer, id).toContain("{{fbName}}");

      const withName = renderTemplate(template, {
        ...initialValues(template),
        fbName: "홍길동",
      });
      expect(withName, id).toContain("(홍길동)");
      expect(withName, id).not.toContain("FB");

      const empty = renderTemplate(template, initialValues(template));
      expect(empty, id).not.toContain("()");
      expect(empty, id).not.toContain("FB khách");
    }
  });

  it("autoLine appends colon separator", () => {
    expect(autoLine("Tên khách")).toBe("Tên khách : ");
    expect(autoLine("SĐT:")).toBe("SĐT: ");
    expect(fieldOutputLine({ key: "a", label: "Nhãn", placeholder: "" })).toBe("Nhãn : ");
    expect(fieldOutputLine({ key: "a", label: "Nhãn", placeholder: "", line: "- 고객명 : " })).toBe(
      "- 고객명 : "
    );
  });

  it("findTemplate searches custom templates too", () => {
    const custom: DocTemplate = {
      id: "custom-1",
      name: "Mẫu test",
      group: "custom",
      isCustom: true,
      fields: [{ key: "a", label: "A", placeholder: "..." }],
    };
    expect(findTemplate("wifi3")?.id).toBe("wifi3");
    expect(findTemplate("custom-1", [custom])?.name).toBe("Mẫu test");
    expect(findTemplate("missing")).toBeUndefined();
    expect(findTemplate(undefined)).toBeUndefined();
    expect(allTemplates([custom])).toHaveLength(BUILTIN_DOC_TEMPLATES.length + 1);
  });
});

describe("doc-storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips doc values", () => {
    const values = { wifi3: { name: "김철수", carrier: "SKB" } };
    saveDocValues(values);
    expect(loadDocValues()).toEqual(values);
  });

  it("returns empty object for corrupt values", () => {
    window.localStorage.setItem("rv.doc.values.v1", "{not json");
    expect(loadDocValues()).toEqual({});
  });

  it("round-trips custom templates", () => {
    const custom: DocTemplate[] = [
      {
        id: "custom-1",
        name: "Mẫu của tôi",
        group: "custom",
        isCustom: true,
        fields: [{ key: "a", label: "Tên", placeholder: "Nhập tên" }],
      },
    ];
    saveCustomTemplates(custom);
    expect(loadCustomTemplates()).toEqual(custom);
  });

  it("drops invalid custom template entries", () => {
    window.localStorage.setItem(
      "rv.doc.custom.v1",
      JSON.stringify([null, { id: "x" }, { id: "ok", name: "n", fields: [] }])
    );
    const loaded = loadCustomTemplates();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].id).toBe("ok");
  });

  it("round-trips ui state", () => {
    saveDocUi({ group: "sk", templateId: "sk1703" });
    expect(loadDocUi()).toEqual({ group: "sk", templateId: "sk1703" });
  });

  it("clearDocValues removes only that template", () => {
    saveDocValues({ wifi3: { name: "a" }, kt: { name: "b" } });
    const next = clearDocValues("wifi3");
    expect(next.wifi3).toBeUndefined();
    expect(next.kt).toEqual({ name: "b" });
    expect(loadDocValues().kt).toEqual({ name: "b" });

    clearDocValues("kt");
    expect(loadDocValues()).toEqual({});
  });
});
