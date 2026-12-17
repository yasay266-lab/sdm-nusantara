import { db } from "@/lib/db";

export async function audit(userId: string | null, aksi: string, target: string, detail: Record<string, unknown> = {}) {
  await db.auditLog.create({ data: { userId, aksi, target, detail: JSON.stringify(detail) } });
}
