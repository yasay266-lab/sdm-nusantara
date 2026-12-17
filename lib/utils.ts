import { clsx, type ClassValue } from "clsx";
export const cn = (...c: ClassValue[]) => clsx(c);

const HURUF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const acak = (n: number, set = HURUF) => {
  const buf = new Uint32Array(n);
  crypto.getRandomValues(buf);
  return Array.from(buf, (x) => set[x % set.length]).join("");
};
export const parseJson = <T,>(s: string | null | undefined, fallback: T): T => {
  try {
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
};
