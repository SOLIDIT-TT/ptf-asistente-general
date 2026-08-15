import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';

const SALT_ROUNDS = 12;

export async function createUserWithPassword(data: {
  email: string;
  password: string;
  name?: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new Error('EMAIL_TAKEN');

  const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);

  return prisma.user.create({
    data: {
      email: data.email,
      password: hashedPassword,
      name: data.name,
    },
  });
}
