import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { generateId } from '@/lib/generateId';

export interface UniversalPlayer {
  id: string;
  name: string;
  score: number;
}

export interface RoundEntry {
  id: string;
  roundNumber: number;
  // Puntos que sumó cada jugador en esa ronda puntual (no el acumulado)
  pointsByPlayer: Record<string, number>;
}

export interface UniversalUpState {
  target: number;
  players: UniversalPlayer[];
  rounds: RoundEntry[];
  configured: boolean;

  setup: (playerNames: string[], target: number) => void;
  addRound: (pointsByPlayer: Record<string, number>) => void;
  addPlayer: (name: string) => void;
  removePlayer: (playerId: string) => void;
  reset: () => void;
}

export const useUniversalUpStore = create<UniversalUpState>()(
  
  persist(
    (set) => ({
      target: 100,
      players: [],
      rounds: [],
      configured: false,

      setup: (playerNames, target) =>
        set({
          target,
          configured: true,
          rounds: [],
          players: playerNames.map((name) => ({
            id: generateId(),
            name,
            score: 0,
          })),
        }),

      addRound: (pointsByPlayer) =>
        set((state) => ({
          players: state.players.map((p) => ({
            ...p,
            score: p.score + (pointsByPlayer[p.id]),
          })),
          rounds: [
            ...state.rounds,
            {
              id: generateId(),
              roundNumber: state.rounds.length + 1,
              pointsByPlayer,
            },
          ],
        })),

      addPlayer: (name) =>
        set((state) => {
          const maxScore = state.players.reduce((max, p) => Math.max(max, p.score), 0);
          return {
            players: [...state.players, { id: generateId(), name, score: maxScore }],
          };
        }),

      removePlayer: (playerId) =>
        set((state) => ({
          players: state.players.filter((p) => p.id !== playerId),
        })),

      reset: () => set({ target: 100, players: [], rounds: [], configured: false }),
    }),
    { name: 'misesiones-universal-up-storage' }
  )
);

export function getUniversalUpWinners(state: UniversalUpState) {
  return state.players.filter((p) => p.score >= state.target);
}
