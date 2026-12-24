import prisma from '@/lib/prisma';
import { computeStreak, dayKeyFor } from '@/lib/gymStreak';

export interface GymSetDTO {
  id: string;
  exercise: string;
  weightKg: number;
  reps: number;
}

export interface GymSessionDTO {
  id: string;
  dayKey: string;
  sets: GymSetDTO[];
}

export interface PreviousExercise {
  dayKey: string;
  sets: { weightKg: number; reps: number }[];
}

const RECENT_SESSIONS = 10;

/** Saca espacios de más: "  press   banca " → "press banca". */
function cleanName(name: string) {
  return name.replace(/\s+/g, ' ').trim();
}

const toSessionDTO = (s: { id: string; dayKey: string; sets: GymSetDTO[] }): GymSessionDTO => ({
  id: s.id,
  dayKey: s.dayKey,
  sets: s.sets.map(({ id, exercise, weightKg, reps }) => ({ id, exercise, weightKg, reps })),
});

/** Todo lo que necesita la pantalla del gimnasio, en una sola llamada. */
export async function getOverview(userId: string) {
  const todayKey = dayKeyFor(new Date());
  const setsOrder = { orderBy: { createdAt: 'asc' as const } };

  const [allDays, today, recent, names, previousSets] = await Promise.all([
    prisma.gymSession.findMany({ where: { userId }, select: { dayKey: true } }),
    prisma.gymSession.findUnique({
      where: { userId_dayKey: { userId, dayKey: todayKey } },
      include: { sets: setsOrder },
    }),
    prisma.gymSession.findMany({
      where: { userId, dayKey: { not: todayKey } },
      orderBy: { dayKey: 'desc' },
      take: RECENT_SESSIONS,
      include: { sets: setsOrder },
    }),
    // Nombres ya usados, para sugerirlos al escribir (los más recientes primero)
    prisma.gymSet.findMany({
      where: { session: { userId } },
      distinct: ['exercise'],
      orderBy: { createdAt: 'desc' },
      select: { exercise: true },
      take: 200,
    }),
    // Series de días anteriores, para mostrar "la última vez hiciste…"
    prisma.gymSet.findMany({
      where: { session: { userId, dayKey: { lt: todayKey } } },
      orderBy: [{ session: { dayKey: 'desc' } }, { createdAt: 'asc' }],
      select: { exercise: true, weightKg: true, reps: true, session: { select: { dayKey: true } } },
      take: 1000,
    }),
  ]);

  // Por ejercicio (sin distinguir mayúsculas), las series del día más reciente
  const previousByExercise: Record<string, PreviousExercise> = {};
  for (const set of previousSets) {
    const key = set.exercise.toLowerCase();
    const entry = previousByExercise[key];
    if (!entry) previousByExercise[key] = { dayKey: set.session.dayKey, sets: [{ weightKg: set.weightKg, reps: set.reps }] };
    else if (entry.dayKey === set.session.dayKey) entry.sets.push({ weightKg: set.weightKg, reps: set.reps });
  }

  return {
    todayKey,
    streak: computeStreak(
      allDays.map((d) => d.dayKey),
      todayKey
    ),
    today: today ? toSessionDTO(today) : null,
    recent: recent.map(toSessionDTO),
    exerciseNames: names.map((n) => n.exercise),
    previousByExercise,
  };
}

/** "Ir al gimnasio": crea la sesión de hoy, o devuelve la que ya existe. */
export async function startToday(userId: string) {
  const dayKey = dayKeyFor(new Date());
  const session = await prisma.gymSession.upsert({
    where: { userId_dayKey: { userId, dayKey } },
    create: { userId, dayKey },
    update: {},
  });
  return { id: session.id, dayKey: session.dayKey };
}

async function assertOwnSession(userId: string, sessionId: string) {
  const session = await prisma.gymSession.findFirst({ where: { id: sessionId, userId }, select: { id: true } });
  if (!session) throw new Error('GYM_SESSION_NOT_FOUND');
}

export async function addSet(
  userId: string,
  sessionId: string,
  data: { exercise: string; weightKg: number; reps: number }
): Promise<GymSetDTO> {
  await assertOwnSession(userId, sessionId);

  const exercise = cleanName(data.exercise).slice(0, 100);
  if (!exercise) throw new Error('EXERCISE_REQUIRED');
  if (!Number.isFinite(data.weightKg) || data.weightKg < 0 || data.weightKg > 1000) throw new Error('INVALID_WEIGHT');
  if (!Number.isInteger(data.reps) || data.reps < 1 || data.reps > 1000) throw new Error('INVALID_REPS');

  // Si ya usaste ese ejercicio con otras mayúsculas ("Press banca" / "press banca"),
  // reusamos cómo lo escribiste la primera vez, así no se parte el historial.
  const existing = await prisma.gymSet.findFirst({
    where: { session: { userId }, exercise },
    select: { exercise: true },
    orderBy: { createdAt: 'asc' },
  });

  const set = await prisma.gymSet.create({
    data: {
      sessionId,
      exercise: existing?.exercise ?? exercise,
      weightKg: Math.round(data.weightKg * 100) / 100,
      reps: data.reps,
    },
  });
  return { id: set.id, exercise: set.exercise, weightKg: set.weightKg, reps: set.reps };
}

export async function deleteSet(userId: string, setId: string) {
  const { count } = await prisma.gymSet.deleteMany({ where: { id: setId, session: { userId } } });
  if (count === 0) throw new Error('GYM_SET_NOT_FOUND');
}

export async function deleteSession(userId: string, sessionId: string) {
  const { count } = await prisma.gymSession.deleteMany({ where: { id: sessionId, userId } });
  if (count === 0) throw new Error('GYM_SESSION_NOT_FOUND');
}
