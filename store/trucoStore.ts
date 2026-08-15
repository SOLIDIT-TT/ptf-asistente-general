import { create } from 'zustand';
import { persist } from 'zustand/middleware';
 
export const TRUCO_WIN_SCORE = 30;
 
export interface TrucoState {
  nosotros: number;
  ellos: number;
  addPoints: (team: 'nosotros' | 'ellos', points: number) => void;
  resetTruco: () => void;
}
 
export const useTrucoStore = create<TrucoState>()(
  persist(
    (set) => ({
      nosotros: 0,
      ellos: 0,
      addPoints: (team, points) =>
        set((state) => ({
          [team]: Math.max(0, Math.min(TRUCO_WIN_SCORE, state[team] + points)),
        })),
      resetTruco: () => set({ nosotros: 0, ellos: 0 }),
    }),
    {
      name: 'misesiones-truco-storage',
    }
  )
);