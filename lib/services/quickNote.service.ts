import prisma from '@/lib/prisma';

export interface QuickNoteData {
  content: string;
  updatedAt: Date;
}

export async function getQuickNote(userId: string): Promise<QuickNoteData | null> {
  const note = await prisma.quickNote.findUnique({ where: { userId } });
  if (!note) return null;
  return { content: note.content, updatedAt: note.updatedAt };
}

export async function saveQuickNote(userId: string, content: string): Promise<QuickNoteData> {
  const note = await prisma.quickNote.upsert({
    where: { userId },
    create: { userId, content },
    update: { content },
  });
  return { content: note.content, updatedAt: note.updatedAt };
}

export async function clearQuickNote(userId: string): Promise<void> {
  await prisma.quickNote.deleteMany({ where: { userId } });
}
