import { create } from 'zustand';

export type Difficulty = 'curious' | 'technical' | 'deep-dive';

interface AppState {
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  idleTimer: number | null;
  setIdleTimer: (t: number | null) => void;
}

export const useStore = create<AppState>((set) => ({
  difficulty: 'curious',
  setDifficulty: (difficulty) => set({ difficulty }),
  idleTimer: null,
  setIdleTimer: (idleTimer) => set({ idleTimer }),
}));

// Difficulty-aware content helper
export function byDifficulty<T>(
  difficulty: Difficulty,
  content: { curious: T; technical: T; 'deep-dive': T }
): T {
  return content[difficulty];
}
