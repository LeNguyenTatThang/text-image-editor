import { create } from "zustand";

interface TextInfoStore {
  charCount: number;
  lineCount: number;
  setTextInfo: (info: { charCount: number; lineCount: number }) => void;
  resetTextInfo: () => void;
}

export const useTextInfoStore = create<TextInfoStore>((set) => ({
  charCount: 0,
  lineCount: 0,
  setTextInfo: ({ charCount, lineCount }) => set({ charCount, lineCount }),
  resetTextInfo: () => set({ charCount: 0, lineCount: 0 }),
}));
