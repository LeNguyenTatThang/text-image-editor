import type { DocTemplate, DocUiState, DocValues } from "@/types/doc";

const VALUES_KEY = "rv.doc.values.v1";
const CUSTOM_KEY = "rv.doc.custom.v1";
const UI_KEY = "rv.doc.ui.v1";

function safeGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // storage full / private mode – bỏ qua
  }
}

function safeRemove(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function loadDocValues(): DocValues {
  const raw = safeGet(VALUES_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as DocValues;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDocValues(values: DocValues): void {
  safeSet(VALUES_KEY, JSON.stringify(values));
}

export function loadCustomTemplates(): DocTemplate[] {
  const raw = safeGet(CUSTOM_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as DocTemplate[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (t) => t && typeof t.id === "string" && typeof t.name === "string" && Array.isArray(t.fields)
    );
  } catch {
    return [];
  }
}

export function saveCustomTemplates(templates: DocTemplate[]): void {
  safeSet(CUSTOM_KEY, JSON.stringify(templates));
}

export function loadDocUi(): DocUiState {
  const raw = safeGet(UI_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as DocUiState;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDocUi(ui: DocUiState): void {
  safeSet(UI_KEY, JSON.stringify(ui));
}

export function clearDocValues(templateId: string): DocValues {
  const values = loadDocValues();
  delete values[templateId];
  if (Object.keys(values).length === 0) {
    safeRemove(VALUES_KEY);
    return {};
  }
  saveDocValues(values);
  return values;
}
