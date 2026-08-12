// lib/services/goals.service.ts
import prisma from "@/lib/prisma";

export async function listGoals(userId: string) {
  return prisma.goal.findMany({ where: { userId } });
}

export async function getGoal(userId: string, goalId: string) {
  const goal = await prisma.goal.findFirst({
    where: { id: goalId, userId }, // 👈 ownership check en la query, no en el código
  });
  if (!goal) throw new Error("NOT_FOUND"); // o una clase NotFoundError propia
  return goal;
}

export async function createGoal(userId: string, data: { title: string; description?: string }) {
  return prisma.goal.create({ data: { ...data, userId } });
}

export async function updateGoal(userId: string, goalId: string, data: Partial<{ title: string; description: string; active: boolean }>) {
  const { count } = await prisma.goal.updateMany({
    where: { id: goalId, userId }, // si no es tuyo, count = 0
    data,
  });
  if (count === 0) throw new Error("NOT_FOUND");
}

export async function deleteGoal(userId: string, goalId: string) {
  const { count } = await prisma.goal.deleteMany({ where: { id: goalId, userId } });
  if (count === 0) throw new Error("NOT_FOUND");
}