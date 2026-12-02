import { describe, it, expect, beforeEach } from "vitest";
import {
  BUILTIN_DOC_TEMPLATES,
  allTemplates,
  autoLine,
  countEmptyFields,
  fieldOutputLine,
  findTemplate,
  initialValues,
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
    expect(text.startsWith("HỒ SƠ WIFI 3 NĂM")).toBe(true);
    expect(text).toContain("고객정보:");
    expect(text).toContain("홈 상품정보");
    expect(text).toContain("- 고객명 : 김철수");
    expect(text).toContain("- 통신사 : SKB");
    expect(text).toContain(template.footer!);
  });

  it("renders wifi1 with divider between sections", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi1")!;
    const text = renderTemplate(template, initialValues(template));
    expect(text).toContain("――――――――――――――");
    expect(text).toContain("★고객명 : ");
    expect(text).toContain("요금 : 24,200Kw");
    expect(text).toContain("약정 : 1년 (기간중 해지시 위약금발생)");
  });

  it("counts empty fields but treats defaults as filled", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi3")!;
    const values = initialValues(template);
    expect(countEmptyFields(template, values)).toBeGreaterThan(0);

    for (const field of template.fields) values[field.key] = "x";
    expect(countEmptyFields(template, values)).toBe(0);
  });

  it("mergeValues prefers saved values over defaults", () => {
    const template = BUILTIN_DOC_TEMPLATES.find((t) => t.id === "wifi3")!;
    const merged = mergeValues(template, { carrier: "LGU+", name: "홍길동" });
    expect(merged.carrier).toBe("LGU+");
    expect(merged.name).toBe("홍길동");
    expect(merged.plan).toBe("500M + Wifi");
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
