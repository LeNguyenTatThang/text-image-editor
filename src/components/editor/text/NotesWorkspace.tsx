"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

const NOTES_KEY = "rv.notes.v1";
const DRAFT_KEY = "rv.notes.draft.v1";

interface Note {
  id: string;
  text: string;
  createdAt: number;
}

function readNotes(): Note[] {
  try {
    const raw = window.localStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (n): n is Note =>
        typeof n === "object" &&
        n !== null &&
        typeof (n as Note).id === "string" &&
        typeof (n as Note).text === "string" &&
        typeof (n as Note).createdAt === "number"
    );
  } catch {
    return [];
  }
}

function writeNotes(notes: Note[]) {
  try {
    window.localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch {
    return;
  }
}

function readDraft(): string {
  try {
    return window.localStorage.getItem(DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeDraft(text: string) {
  try {
    window.localStorage.setItem(DRAFT_KEY, text);
  } catch {
    return;
  }
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotesWorkspace() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [draft, setDraft] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setNotes(readNotes());
      setDraft(readDraft());
      setReady(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready) writeDraft(draft);
  }, [draft, ready]);

  const addNote = useCallback(() => {
    const text = draft.trim();
    if (!text) return;
    const note: Note = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text,
      createdAt: Date.now(),
    };
    const next = [note, ...notes];
    setNotes(next);
    writeNotes(next);
    setDraft("");
    writeDraft("");
    toast.success("Đã lưu lưu ý");
  }, [draft, notes]);

  const removeNote = useCallback(
    (id: string) => {
      const next = notes.filter((n) => n.id !== id);
      setNotes(next);
      writeNotes(next);
      toast.success("Đã xoá lưu ý");
    },
    [notes]
  );

  const copyNote = useCallback(async (text: string) => {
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
    toast.success("Đã sao chép");
  }, []);

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      <div className="w-1/2 flex flex-col border-r border-zinc-200/60 dark:border-zinc-800/60">
        <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-200/60 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-900/30">
          <span className="text-[10px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
            Lưu ý mới
          </span>
          <span className="text-[10px] text-zinc-400 dark:text-zinc-600">
            Tự động lưu nháp
          </span>
        </div>
        <div className="flex-1 p-3 min-h-0 flex flex-col gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                addNote();
              }
            }}
            placeholder="Nhập nội dung cần ghi nhớ... (Ctrl+Enter để thêm)"
            className="w-full flex-1 text-sm text-zinc-800 bg-white border border-zinc-200/80 rounded-xl px-4 py-3 focus:outline-none focus:border-[#1677FF]/50 focus:ring-2 focus:ring-[#1677FF]/10 resize-none overflow-y-auto leading-relaxed transition-all duration-150 min-h-[120px] dark:text-zinc-200 dark:bg-zinc-900/60 dark:border-zinc-800 dark:focus:border-[#00D9FF]/50 dark:focus:ring-[#00D9FF]/10 placeholder:text-zinc-300 dark:placeholder:text-zinc-600"
          />
          <button
            onClick={addNote}
            disabled={!draft.trim()}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#1677FF] text-white hover:bg-[#1677FF]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 shadow-sm shadow-[#1677FF]/20 active:scale-[0.98] dark:bg-[#00D9FF] dark:text-[#020B2D] dark:hover:bg-[#00D9FF]/90"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Thêm lưu ý
          </button>
        </div>
      </div>

      <div className="w-1/2 flex flex-col min-h-0">
        <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-200/60 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-900/30">
          <span className="text-[10px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
            Đã lưu
          </span>
          <span className="text-[10px] text-zinc-400 dark:text-zinc-600 tabular-nums">
            {notes.length} lưu ý
          </span>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {notes.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-1 text-zinc-300 dark:text-zinc-700 text-xs">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Chưa có lưu ý nào
            </div>
          ) : (
            notes.map((note) => (
              <div
                key={note.id}
                className="animate-slide-in group rounded-lg px-3 py-2 border border-transparent hover:border-[#1677FF]/10 dark:hover:border-[#00D9FF]/10 hover:bg-[#1677FF]/5 dark:hover:bg-[#00D9FF]/5 transition-all duration-150"
              >
                <div className="flex items-start gap-2">
                  <p className="flex-1 min-w-0 text-sm whitespace-pre-wrap break-words leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {note.text}
                  </p>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => copyNote(note.text)}
                      className="p-1.5 rounded-md text-zinc-400 hover:text-[#1677FF] hover:bg-[#1677FF]/10 dark:hover:text-[#00D9FF] dark:hover:bg-[#00D9FF]/10 transition-all"
                      title="Sao chép"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                      </svg>
                    </button>
                    <button
                      onClick={() => removeNote(note.id)}
                      className="p-1.5 rounded-md text-zinc-400 hover:text-red-400 hover:bg-red-400/10 transition-all"
                      title="Xoá"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                <span className="text-[10px] text-zinc-400 dark:text-zinc-600 tabular-nums">
                  {formatDate(note.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
