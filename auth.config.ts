import type { NextAuthConfig } from "next-auth";

const AREA: Record<string, string[]> = {
  "/akun": ["PESERTA", "PENYELENGGARA", "ADMIN"],
  "/bayar": ["PESERTA", "PENYELENGGARA", "ADMIN"],
  "/penyelenggara-panel": ["PENYELENGGARA"],
  "/admin": ["ADMIN"],
};
export const BERANDA_ROLE: Record<string, string> = { PESERTA: "/akun", PENYELENGGARA: "/penyelenggara-panel", ADMIN: "/admin" };

// Konfigurasi yang aman dijalankan di middleware (tanpa Prisma/bcrypt).
export const authConfig = {
  pages: { signIn: "/masuk" },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname;
      const area = Object.keys(AREA).find((p) => path === p || path.startsWith(p + "/"));
      if (!area) return true;
      const role = auth?.user?.role;
      if (!role) return false; // diarahkan ke /masuk
      if (!AREA[area]!.includes(role)) return Response.redirect(new URL(BERANDA_ROLE[role] ?? "/", request.nextUrl));
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.uid = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.uid as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
