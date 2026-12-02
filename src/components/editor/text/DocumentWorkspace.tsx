"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import type { DocField, DocGroupId, DocTemplate, DocValues } from "@/types/doc";
import { DOC_GROUPS } from "@/types/doc";
import {
  allTemplates,
  countEmptyFields,
  initialValues,
  isConstField,
  mergeValues,
  renderTemplate,
} from "@/lib/doc-templates";
import {
  loadCustomTemplates,
  loadDocUi,
  loadDocValues,
  saveCustomTemplates,
  saveDocUi,
  saveDocValues,
} from "@/lib/doc-storage";

const GROUP_ICONS: Record<DocGroupId, string> = {
  wifi: "M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.14 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0",
  sk: "M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z",
  kt: "M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z",
  lg: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
  custom: "M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.196-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.783-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z",
};

const INPUT_CLASS =
  "w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-[12px] text-zinc-700 dark:text-zinc-200 placeholder:text-zinc-300 dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/30 dark:focus:ring-[#00D9FF]/30 focus:border-[#1677FF]/50 dark:focus:border-[#00D9FF]/50 transition-all duration-150";

function Icon({ d, className = "w-3.5 h-3.5" }: { d: string; className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
    </svg>
  );
}

const DOC_ICON =
  "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z";
const COPY_ICON =
  "M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3";
const CHECK_ICON = "M5 13l4 4L19 7";
const PLUS_ICON = "M12 4v16m8-8H4";
const TRASH_ICON =
  "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16";
const EDIT_ICON =
  "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z";

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
}

interface DialogFieldDraft {
  key: string;
  label: string;
  placeholder: string;
  default: string;
}

interface TemplateDialogProps {
  initial: DocTemplate | null;
  onSave: (template: DocTemplate) => void;
  onClose: () => void;
}

function TemplateDialog({ initial, onSave, onClose }: TemplateDialogProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [group, setGroup] = useState<DocGroupId>(initial?.group ?? "custom");
  const [header, setHeader] = useState(initial?.header ?? "");
  const [footer, setFooter] = useState(initial?.footer ?? "");
  const [fields, setFields] = useState<DialogFieldDraft[]>(
    initial
      ? initial.fields.map((field) => ({
          key: field.key,
          label: field.label,
          placeholder: field.placeholder,
          default: field.default ?? "",
        }))
      : [
          { key: "f1", label: "", placeholder: "", default: "" },
          { key: "f2", label: "", placeholder: "", default: "" },
        ]
  );

  const updateField = (index: number, patch: Partial<DialogFieldDraft>) => {
    setFields((prev) => prev.map((field, i) => (i === index ? { ...field, ...patch } : field)));
  };

  const moveField = (index: number, dir: -1 | 1) => {
    setFields((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeField = (index: number) => {
    setFields((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    const cleaned = fields.filter((field) => field.label.trim());
    if (!name.trim()) {
      toast.error("Nhập tên mẫu hồ sơ");
      return;
    }
    if (cleaned.length === 0) {
      toast.error("Thêm ít nhất một trường");
      return;
    }

    const template: DocTemplate = {
      id: initial?.id ?? `custom-${Date.now()}`,
      name: name.trim(),
      group,
      isCustom: true,
      header: header || undefined,
      footer: footer || undefined,
      fields: cleaned.map((field, index) => ({
        key: field.key || `f${index + 1}`,
        label: field.label.trim(),
        placeholder: field.placeholder.trim() || `Nhập ${field.label.trim().toLowerCase()}`,
        default: field.default || undefined,
      })),
    };
    onSave(template);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 shadow-2xl overflow-hidden">
        <header className="flex items-center justify-between px-4 py-3 border-b border-zinc-200/70 dark:border-zinc-800/70">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#1677FF]/10 text-[#1677FF] dark:bg-[#00D9FF]/10 dark:text-[#00D9FF]">
              <Icon d={DOC_ICON} className="w-3.5 h-3.5" />
            </span>
            <h2 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">
              {initial ? "Sửa mẫu hồ sơ" : "Thêm mẫu hồ sơ"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 transition-all"
            title="Đóng"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Tên mẫu
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: HỒ SƠ WIFI 2 NĂM"
                className={`${INPUT_CLASS} mt-1`}
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Nhóm
              </span>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value as DocGroupId)}
                className={`${INPUT_CLASS} mt-1 cursor-pointer`}
              >
                {DOC_GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Dòng đầu (tuỳ chọn)
            </span>
            <textarea
              value={header}
              onChange={(e) => setHeader(e.target.value)}
              placeholder={"Tiêu đề mẫu\n――――――――――――――"}
              rows={2}
              className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-2 text-[12px] text-zinc-700 dark:text-zinc-200 placeholder:text-zinc-300 dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/30 dark:focus:ring-[#00D9FF]/30 resize-none"
            />
          </label>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Các trường ({fields.length})
              </span>
              <button
                onClick={() =>
                  setFields((prev) => [
                    ...prev,
                    { key: `f${Date.now()}`, label: "", placeholder: "", default: "" },
                  ])
                }
                className="flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md bg-[#1677FF]/10 text-[#1677FF] hover:bg-[#1677FF]/20 dark:bg-[#00D9FF]/10 dark:text-[#00D9FF] dark:hover:bg-[#00D9FF]/20 transition-all"
              >
                <Icon d={PLUS_ICON} className="w-3 h-3" />
                Thêm trường
              </button>
            </div>

            <div className="space-y-2">
              {fields.map((field, index) => (
                <div
                  key={field.key}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-800/30 p-2"
                >
                  <div className="flex items-start gap-1.5">
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      <input
                        value={field.label}
                        onChange={(e) => updateField(index, { label: e.target.value })}
                        placeholder="Nhãn (VD: Tên khách hàng)"
                        className={INPUT_CLASS}
                      />
                      <input
                        value={field.placeholder}
                        onChange={(e) => updateField(index, { placeholder: e.target.value })}
                        placeholder="Placeholder tiếng Việt"
                        className={INPUT_CLASS}
                      />
                      <input
                        value={field.default}
                        onChange={(e) => updateField(index, { default: e.target.value })}
                        placeholder="Giá trị mặc định"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <button
                        onClick={() => moveField(index, -1)}
                        disabled={index === 0}
                        className="w-6 h-5 rounded text-[10px] font-bold text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-30 transition-all"
                        title="Lên"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => moveField(index, 1)}
                        disabled={index === fields.length - 1}
                        className="w-6 h-5 rounded text-[10px] font-bold text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-30 transition-all"
                        title="Xuống"
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => removeField(index)}
                        className="w-6 h-5 rounded text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-all"
                        title="Xoá trường"
                      >
                        <Icon d={TRASH_ICON} className="w-3 h-3 mx-auto" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Dòng cuối (tuỳ chọn)
            </span>
            <textarea
              value={footer}
              onChange={(e) => setFooter(e.target.value)}
              placeholder="Ghi chú / yêu cầu gửi kèm..."
              rows={2}
              className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-2 text-[12px] text-zinc-700 dark:text-zinc-200 placeholder:text-zinc-300 dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/30 dark:focus:ring-[#00D9FF]/30 resize-none"
            />
          </label>
        </div>

        <footer className="flex items-center justify-end gap-2 px-4 py-3 border-t border-zinc-200/70 dark:border-zinc-800/70">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-[11px] font-semibold rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
          >
            Huỷ
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-1.5 text-[11px] font-semibold rounded-lg bg-[#1677FF] text-white hover:bg-[#1677FF]/90 dark:bg-[#00D9FF] dark:text-[#020B2D] dark:hover:bg-[#00D9FF]/90 shadow-sm transition-all active:scale-[0.97]"
          >
            Lưu mẫu
          </button>
        </footer>
      </div>
    </div>
  );
}

export default function DocumentWorkspace() {
  const [hydrated, setHydrated] = useState(false);
  const [values, setValues] = useState<DocValues>({});
  const [custom, setCustom] = useState<DocTemplate[]>([]);
  const [group, setGroup] = useState<DocGroupId>("wifi");
  const [templateId, setTemplateId] = useState("wifi3");
  const [copied, setCopied] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; template: DocTemplate | null }>({
    open: false,
    template: null,
  });

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const savedValues = loadDocValues();
      const savedCustom = loadCustomTemplates();
      const ui = loadDocUi();
      const list = allTemplates(savedCustom);
      const template = list.find((t) => t.id === ui.templateId) ?? list[0];
      setValues(savedValues);
      setCustom(savedCustom);
      setTemplateId(template?.id ?? "wifi3");
      setGroup(
        ui.group && DOC_GROUPS.some((g) => g.id === ui.group)
          ? ui.group
          : template?.group ?? "wifi"
      );
      setHydrated(true);
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => saveDocValues(values), 300);
    return () => clearTimeout(timer);
  }, [values, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveCustomTemplates(custom);
  }, [custom, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveDocUi({ group, templateId });
  }, [group, templateId, hydrated]);

  const templates = useMemo(() => allTemplates(custom), [custom]);
  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === templateId) ?? templates[0],
    [templates, templateId]
  );
  const groupTemplates = useMemo(
    () => templates.filter((t) => t.group === group),
    [templates, group]
  );
  const activeValues = useMemo(() => {
    if (!activeTemplate) return {};
    return mergeValues(activeTemplate, values[activeTemplate.id]);
  }, [activeTemplate, values]);
  const rendered = useMemo(
    () => (activeTemplate ? renderTemplate(activeTemplate, activeValues) : ""),
    [activeTemplate, activeValues]
  );
  const emptyCount = useMemo(
    () => (activeTemplate ? countEmptyFields(activeTemplate, activeValues) : 0),
    [activeTemplate, activeValues]
  );

  const selectGroup = useCallback(
    (id: DocGroupId) => {
      setGroup(id);
      const first = templates.find((t) => t.group === id);
      if (first) setTemplateId(first.id);
    },
    [templates]
  );

  const updateField = useCallback(
    (key: string, value: string) => {
      if (!activeTemplate) return;
      setValues((prev) => ({
        ...prev,
        [activeTemplate.id]: {
          ...mergeValues(activeTemplate, prev[activeTemplate.id]),
          [key]: value,
        },
      }));
    },
    [activeTemplate]
  );

  const resetTemplate = useCallback(() => {
    if (!activeTemplate) return;
    setValues((prev) => {
      const next = { ...prev };
      next[activeTemplate.id] = initialValues(activeTemplate);
      return next;
    });
    toast.success("Đã xoá dữ liệu mẫu này");
  }, [activeTemplate]);

  const handleCopy = useCallback(async () => {
    if (!rendered.trim()) return;
    await copyText(rendered);
    setCopied(true);
    toast.success("Đã sao chép hồ sơ");
    setTimeout(() => setCopied(false), 1200);
  }, [rendered]);

  const handleSaveTemplate = useCallback(
    (template: DocTemplate) => {
      setCustom((prev) => {
        const exists = prev.some((t) => t.id === template.id);
        return exists ? prev.map((t) => (t.id === template.id ? template : t)) : [...prev, template];
      });
      setTemplateId(template.id);
      setGroup(template.group);
      setDialog({ open: false, template: null });
      toast.success("Đã lưu mẫu");
    },
    []
  );

  const handleDeleteTemplate = useCallback(() => {
    if (!activeTemplate?.isCustom) return;
    if (!window.confirm(`Xoá mẫu "${activeTemplate.name}"?`)) return;
    setCustom((prev) => prev.filter((t) => t.id !== activeTemplate.id));
    setValues((prev) => {
      const next = { ...prev };
      delete next[activeTemplate.id];
      return next;
    });
    const fallback = templates.find((t) => t.id !== activeTemplate.id);
    if (fallback) {
      setTemplateId(fallback.id);
      setGroup(fallback.group);
    }
    toast.success("Đã xoá mẫu");
  }, [activeTemplate, templates]);

  if (!hydrated) {
    return (
      <div className="flex flex-1 min-h-0 items-center justify-center">
        <div className="w-5 h-5 border-2 border-[#1677FF] border-t-transparent rounded-full animate-spin dark:border-[#00D9FF]" />
      </div>
    );
  }

  if (!activeTemplate) {
    return (
      <div className="flex flex-1 min-h-0 flex-col items-center justify-center gap-3 text-zinc-400 dark:text-zinc-500">
        <p className="text-sm">Chưa có mẫu hồ sơ nào</p>
        <button
          onClick={() => setDialog({ open: true, template: null })}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg bg-[#1677FF] text-white hover:bg-[#1677FF]/90 dark:bg-[#00D9FF] dark:text-[#020B2D] transition-all"
        >
          <Icon d={PLUS_ICON} className="w-3 h-3" />
          Thêm mẫu
        </button>
      </div>
    );
  }

  const sections = activeTemplate.sections ?? [];
  const visibleFields = activeTemplate.fields.filter((field) => !field.hidden);
  const unsectioned = visibleFields.filter((field) => !field.section);

  const renderField = (field: DocField) => {
    const isConst = isConstField(field);
    return (
      <div key={field.key} className="block min-w-0">
        <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 truncate">
          {field.label}
        </span>
        {isConst ? (
          <div className="w-full min-h-8 rounded-lg border border-dashed border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 px-2.5 py-1.5 text-[12px] font-medium text-zinc-600 dark:text-zinc-300 flex items-center gap-2 mt-1">
            <span className="flex-1 truncate">{activeValues[field.key] ?? field.default ?? ""}</span>
            <span className="shrink-0 text-[8px] font-bold uppercase tracking-wider px-1 py-0.5 rounded bg-zinc-200/80 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400">
              cố định
            </span>
          </div>
        ) : field.options && field.options.length > 0 ? (
          <select
            value={activeValues[field.key] ?? ""}
            onChange={(e) => updateField(field.key, e.target.value)}
            className={`${INPUT_CLASS} mt-1 cursor-pointer`}
          >
            {field.options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            value={activeValues[field.key] ?? ""}
            onChange={(e) => updateField(field.key, e.target.value)}
            placeholder={field.placeholder}
            className={`${INPUT_CLASS} mt-1`}
          />
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* Sidebar: nhóm + mẫu */}
      <aside className="w-48 shrink-0 flex flex-col border-r border-zinc-200/60 dark:border-zinc-800/60 bg-zinc-50/40 dark:bg-zinc-900/30 overflow-y-auto">
        <div className="px-3 py-2 border-b border-zinc-200/60 dark:border-zinc-800/60">
          <span className="text-[10px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
            Nhóm hồ sơ
          </span>
        </div>
        <div className="p-2 flex flex-col gap-0.5">
          {DOC_GROUPS.map((g) => {
            const isActive = group === g.id;
            const count = templates.filter((t) => t.group === g.id).length;
            return (
              <div key={g.id}>
                <button
                  onClick={() => selectGroup(g.id)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-150 ${
                    isActive
                      ? "bg-[#1677FF] text-white shadow-md shadow-[#1677FF]/20 dark:bg-[#00D9FF] dark:text-[#020B2D] dark:shadow-[#00D9FF]/20"
                      : "text-zinc-600 dark:text-zinc-300 hover:bg-[#1677FF]/5 dark:hover:bg-[#00D9FF]/5 hover:text-[#1677FF] dark:hover:text-[#00D9FF]"
                  }`}
                >
                  <Icon d={GROUP_ICONS[g.id]} className="w-3.5 h-3.5 shrink-0" />
                  <span className="flex-1 text-left truncate">{g.label}</span>
                  <span
                    className={`text-[9px] font-bold px-1 py-0.5 rounded ${
                      isActive
                        ? "bg-white/20 dark:bg-[#020B2D]/20"
                        : "bg-zinc-200/70 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>

                {isActive && (
                  <div className="ml-3 mt-0.5 flex flex-col gap-0.5 border-l border-zinc-200 dark:border-zinc-800 pl-1.5">
                    {groupTemplates.length === 0 && (
                      <p className="px-1.5 py-1 text-[10px] text-zinc-400 dark:text-zinc-500">
                        Chưa có mẫu
                      </p>
                    )}
                    {groupTemplates.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setTemplateId(t.id)}
                        className={`w-full text-left px-1.5 py-1 rounded-md text-[10.5px] font-medium transition-all duration-150 truncate ${
                          t.id === activeTemplate.id
                            ? "bg-[#1677FF]/10 text-[#1677FF] dark:bg-[#00D9FF]/10 dark:text-[#00D9FF] font-semibold"
                            : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                        }`}
                        title={t.name}
                      >
                        {t.name}
                        {t.isCustom && <span className="ml-1 text-[8px] opacity-70">★</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-auto p-2 border-t border-zinc-200/60 dark:border-zinc-800/60">
          <button
            onClick={() => setDialog({ open: true, template: null })}
            className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold rounded-lg bg-[#1677FF]/10 text-[#1677FF] hover:bg-[#1677FF]/20 dark:bg-[#00D9FF]/10 dark:text-[#00D9FF] dark:hover:bg-[#00D9FF]/20 transition-all active:scale-[0.97]"
          >
            <Icon d={PLUS_ICON} className="w-3 h-3" />
            Thêm mẫu
          </button>
        </div>
      </aside>

      {/* Nội dung */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="flex items-center gap-2 px-3 py-2 border-b border-zinc-200/60 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-900/30">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#1677FF]/10 text-[#1677FF] dark:bg-[#00D9FF]/10 dark:text-[#00D9FF] shrink-0">
            <Icon d={DOC_ICON} className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[12px] font-bold text-zinc-800 dark:text-zinc-100 truncate">
              {activeTemplate.name}
            </h2>
            {activeTemplate.note && (
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">
                {activeTemplate.note}
              </p>
            )}
          </div>

          {emptyCount > 0 && (
            <span className="shrink-0 px-1.5 py-0.5 text-[9px] font-bold rounded-md bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
              còn {emptyCount} ô trống
            </span>
          )}

          <button
            onClick={resetTemplate}
            className="shrink-0 flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md text-zinc-500 dark:text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-900/20 transition-all"
            title="Xoá dữ liệu đã điền của mẫu này"
          >
            <Icon d={TRASH_ICON} className="w-3 h-3" />
            Xoá dữ liệu
          </button>

          {activeTemplate.isCustom && (
            <>
              <button
                onClick={() => setDialog({ open: true, template: activeTemplate })}
                className="shrink-0 flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md text-zinc-500 dark:text-zinc-400 hover:text-[#1677FF] hover:bg-[#1677FF]/5 dark:hover:text-[#00D9FF] transition-all"
                title="Sửa mẫu"
              >
                <Icon d={EDIT_ICON} className="w-3 h-3" />
                Sửa
              </button>
              <button
                onClick={handleDeleteTemplate}
                className="shrink-0 flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md text-zinc-500 dark:text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-900/20 transition-all"
                title="Xoá mẫu"
              >
                <Icon d={TRASH_ICON} className="w-3 h-3" />
                Xoá mẫu
              </button>
            </>
          )}

          <button
            onClick={handleCopy}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg shadow-sm transition-all active:scale-[0.97] ${
              copied
                ? "bg-[#00D9FF] text-[#020B2D]"
                : "bg-[#1677FF] text-white hover:bg-[#1677FF]/90 dark:bg-[#00D9FF] dark:text-[#020B2D] dark:hover:bg-[#00D9FF]/90"
            }`}
            title="Sao chép hồ sơ đã điền"
          >
            <Icon d={copied ? CHECK_ICON : COPY_ICON} className="w-3.5 h-3.5" />
            {copied ? "Đã copy" : "Copy"}
          </button>
        </header>

        <div className="flex-1 min-h-0 flex">
          {/* Form */}
          <div className="flex-1 min-w-0 overflow-y-auto px-3 py-3">
            <div className="space-y-4">
              {unsectioned.length > 0 && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
                  {unsectioned.map(renderField)}
                </div>
              )}

              {sections.map((section) => {
                const fields = visibleFields.filter((f) => f.section === section.id);
                if (fields.length === 0) return null;
                return (
                  <section key={section.id}>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#1677FF] dark:text-[#00D9FF]">
                        {section.label}
                      </h3>
                      <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
                    </div>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
                      {fields.map(renderField)}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>

          {/* Preview */}
          <div className="w-[42%] min-w-[260px] max-w-[520px] flex flex-col border-l border-zinc-200/60 dark:border-zinc-800/60 bg-zinc-50/30 dark:bg-zinc-900/20">
            <div className="px-3 py-2 border-b border-zinc-200/60 dark:border-zinc-800/60 flex items-center justify-between">
              <span className="text-[10px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                Xem trước
              </span>
              <span className="text-[9px] text-zinc-400 dark:text-zinc-500">
                {rendered.length} ký tự
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 min-h-0">
              <pre className="whitespace-pre-wrap break-words text-[12px] leading-relaxed text-zinc-700 dark:text-zinc-300 font-medium">
                {rendered}
              </pre>
            </div>
            <div className="p-2 border-t border-zinc-200/60 dark:border-zinc-800/60">
              <button
                onClick={handleCopy}
                className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold rounded-lg shadow-sm transition-all active:scale-[0.97] ${
                  copied
                    ? "bg-[#00D9FF] text-[#020B2D]"
                    : "bg-[#1677FF] text-white hover:bg-[#1677FF]/90 dark:bg-[#00D9FF] dark:text-[#020B2D] dark:hover:bg-[#00D9FF]/90"
                }`}
              >
                <Icon d={copied ? CHECK_ICON : COPY_ICON} className="w-3.5 h-3.5" />
                {copied ? "Đã sao chép" : "Sao chép hồ sơ"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {dialog.open && (
        <TemplateDialog
          initial={dialog.template}
          onSave={handleSaveTemplate}
          onClose={() => setDialog({ open: false, template: null })}
        />
      )}
    </div>
  );
}
