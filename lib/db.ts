import { PrismaClient } from "@prisma/client";

// Satu instance Prisma per proses (hindari koneksi berlipat saat hot reload).
const g = globalThis as unknown as { prisma?: PrismaClient };
export const db = g.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prisma = db;
