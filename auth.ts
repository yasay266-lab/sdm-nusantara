import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { db } from "@/lib/db";

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

// Batas percobaan login sederhana per email (di memori proses).
const gagal = new Map<string, { n: number; sampai: number }>();

class TerlaluBanyak extends CredentialsSignin {
  code = "terlalu_banyak";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = schema.safeParse(raw);
        if (!parsed.success) return null;
        const email = parsed.data.email.toLowerCase();
        const g = gagal.get(email);
        if (g && g.n >= 5 && g.sampai > Date.now()) throw new TerlaluBanyak();
        const u = await db.user.findUnique({ where: { email } });
        if (!u || !(await bcrypt.compare(parsed.data.password, u.passwordHash))) {
          const n = (g && g.sampai > Date.now() ? g.n : 0) + 1;
          gagal.set(email, { n, sampai: Date.now() + 10 * 60e3 });
          return null;
        }
        gagal.delete(email);
        return { id: u.id, name: u.nama, email: u.email, role: u.role };
      },
    }),
  ],
});
