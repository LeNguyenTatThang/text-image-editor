"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import EditorHeader from "./EditorHeader";
import EditorFooter from "./EditorFooter";
import EditorNav from "./EditorNav";
import ImageWorkspace from "./images/ImageWorkspace";
import { useTextInfoStore } from "@/store/text-info.store";

export default function Editor({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const charCount = useTextInfoStore((s) => s.charCount);
  const lineCount = useTextInfoStore((s) => s.lineCount);
  const [splitRatio, setSplitRatio] = useState(70);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const onDragStart = (e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    const onDragMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const pct = (y / rect.height) * 100;
      setSplitRatio(Math.min(Math.max(pct, 20), 80));
    };
    const onDragEnd = () => {
      isDragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", onDragMove);
    window.addEventListener("mouseup", onDragEnd);
    return () => {
      window.removeEventListener("mousemove", onDragMove);
      window.removeEventListener("mouseup", onDragEnd);
    };
  }, []);

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white">
      <EditorHeader />
      <EditorNav />
      {isHome ? (
        <div ref={containerRef} className="flex-1 flex flex-col min-h-0">
          <div style={{ height: `${splitRatio}%` }} className="min-h-0 overflow-hidden">
            <div className="h-full flex flex-col min-h-0">{children}</div>
          </div>
          <div
            onMouseDown={onDragStart}
            className="h-1.5 bg-zinc-200 dark:bg-zinc-800 hover:bg-blue-400 dark:hover:bg-blue-500 cursor-row-resize shrink-0 transition-colors duration-150 flex items-center justify-center group"
          >
            <div className="w-8 h-0.5 rounded-full bg-zinc-400 dark:bg-zinc-600 group-hover:bg-white transition-colors" />
          </div>
          <div style={{ height: `${100 - splitRatio}%` }} className="min-h-0 overflow-hidden">
            <ImageWorkspace />
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-hidden">
          <div className="h-full flex flex-col min-h-0">{children}</div>
        </div>
      )}
      <EditorFooter charCount={charCount} lineCount={lineCount} />
    </div>
  );
}
