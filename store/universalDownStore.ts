// store/universalDownStore.ts
import { generateId } from '@/lib/generateId';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface UniversalPlayer {
  id: string;
  name: string;
  score: number;
}

export interface UniversalDownState {
  initialScore: number;
  players: UniversalPlayer[];
  configured: boolean;

  setup: (playerNames: string[], initialScore: number) => void;
  subtractRoundPoints: (playerId: string, points: number) => void;
  addPlayer: (name: string) => void;
  removePlayer: (playerId: string) => void;
  reset: () => void;
}

export const useUniversalDownStore = create<UniversalDownState>()(
  persist(
    (set) => ({
      initialScore: 100,
      players: [],
      configured: false,

      setup: (playerNames, initialScore) =>
        set({
          initialScore,
          configured: true,
          players: playerNames.map((name) => ({
            id: generateId(),
            name,
            score: initialScore,
          })),
        }),

      subtractRoundPoints: (playerId, points) =>
        set((state) => ({
          players: state.players.map((p) =>
            p.id === playerId ? { ...p, score: Math.max(0, p.score - points) } : p
          ),
        })),


      addPlayer: (name) =>
        set((state) => {
          const minScore =
            state.players.length > 0
              ? state.players.reduce((min, p) => Math.min(min, p.score), state.players[0].score)
              : state.initialScore;
          return {
            players: [...state.players, { id: generateId(), name, score: minScore }],
          };
        }),

      removePlayer: (playerId) =>
        set((state) => ({
          players: state.players.filter((p) => p.id !== playerId),
        })),

      reset: () => set({ initialScore: 100, players: [], configured: false }),
    }),
    { name: 'misesiones-universal-down-storage' }
  )
);

export function getUniversalDownWinners(state: UniversalDownState) {
  return state.players.filter((p) => p.score <= 0);
}