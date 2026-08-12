// lib/permissions.ts
import prisma from "./prisma";

export async function getUserPermissions(userId: string): Promise<Set<string>> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: {
      permissions: true,
      roles: { include: { permissions: true } },
    },
  });

  const perms = new Set<string>();
  user.permissions.forEach((p) => perms.add(p.name));
  user.roles.forEach((r) => r.permissions.forEach((p) => perms.add(p.name)));
  return perms;
}

export async function hasPermission(userId: string, permission: string) {
  const perms = await getUserPermissions(userId);
  return perms.has(permission);
}