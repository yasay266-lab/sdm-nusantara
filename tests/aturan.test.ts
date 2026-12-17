import { describe, expect, it } from "vitest";
import {
  bacaQr, bolehTransisi, cekPromo, dalamJamTenang, hashSertifikat, hitungHarga, hitungPencairan,
  isiQr, nomorSertifikat, persenRefund, rataRating, transisi, TransisiTidakSah,
} from "@/lib/services/aturan";

const H = (n: number) => new Date(Date.UTC(2027, 0, 20) - n * 864e5);
const mulai = new Date(Date.UTC(2027, 0, 20));

describe("mesin status pendaftaran", () => {
  it("menerima transisi sah", () => {
    expect(transisi("MENUNGGU_BAYAR", "LUNAS")).toBe("LUNAS");
    expect(transisi("LUNAS", "REFUND")).toBe("REFUND");
    expect(transisi("MENUNGGU_BAYAR", "KEDALUWARSA")).toBe("KEDALUWARSA");
  });
  it("menolak transisi tidak sah", () => {
    expect(() => transisi("KEDALUWARSA", "LUNAS")).toThrow(TransisiTidakSah);
    expect(() => transisi("REFUND", "LUNAS")).toThrow(TransisiTidakSah);
    expect(() => transisi("LUNAS", "MENUNGGU_BAYAR")).toThrow();
    expect(() => transisi("ANEH", "LUNAS")).toThrow();
    expect(bolehTransisi("DIBATALKAN", "LUNAS")).toBe(false);
  });
});

describe("harga, promo, refund", () => {
  it("menghitung diskon persen dan nominal", () => {
    expect(hitungHarga(850000, 2, { tipe: "PERSEN", nilai: 10 })).toEqual({ subtotal: 1700000, diskon: 170000, total: 1530000 });
    expect(hitungHarga(100000, 1, { tipe: "NOMINAL", nilai: 250000 })).toEqual({ subtotal: 100000, diskon: 100000, total: 0 });
    expect(hitungHarga(0, 3, { tipe: "PERSEN", nilai: 50 }).total).toBe(0);
  });
  it("menolak jumlah tidak sah", () => {
    expect(() => hitungHarga(1000, 0, null)).toThrow();
    expect(() => hitungHarga(1000, 1.5, null)).toThrow();
  });
  it("memeriksa promo", () => {
    const now = new Date("2027-01-01");
    expect(cekPromo(null, now)).toMatch(/tidak ditemukan/);
    expect(cekPromo({ tipe: "PERSEN", nilai: 10, kuota: 5, terpakai: 5, berlakuHingga: new Date("2027-02-01") }, now)).toMatch(/habis/);
    expect(cekPromo({ tipe: "PERSEN", nilai: 10, kuota: 5, terpakai: 0, berlakuHingga: new Date("2026-12-01") }, now)).toMatch(/kedaluwarsa/);
    expect(cekPromo({ tipe: "PERSEN", nilai: 10, kuota: 5, terpakai: 0, berlakuHingga: new Date("2027-02-01") }, now)).toBeNull();
  });
  it("refund 100/50/0 sesuai H-7 dan H-3", () => {
    expect(persenRefund(mulai, H(10))).toBe(100);
    expect(persenRefund(mulai, H(7))).toBe(100);
    expect(persenRefund(mulai, H(5))).toBe(50);
    expect(persenRefund(mulai, H(3))).toBe(50);
    expect(persenRefund(mulai, H(1))).toBe(0);
  });
});

describe("fee & pencairan", () => {
  it("memotong fee 5%", () => {
    expect(hitungPencairan(1000000)).toEqual({ bruto: 1000000, fee: 50000, bersih: 950000 });
    expect(hitungPencairan(0).bersih).toBe(0);
  });
});

describe("QR tiket", () => {
  it("QR asli lolos, QR palsu ditolak", () => {
    const qr = isiQr("TKT-AB12CD", "rahasia");
    expect(bacaQr(qr, "rahasia")).toEqual({ kode: "TKT-AB12CD", manual: false });
    expect(bacaQr(qr, "rahasia-lain")).toBeNull();
    expect(bacaQr(qr.replace("AB12CD", "AB12CE"), "rahasia")).toBeNull();
  });
  it("menerima kode manual", () => {
    expect(bacaQr(" tkt-ab12cd ", "x")).toEqual({ kode: "TKT-AB12CD", manual: true });
    expect(bacaQr("sembarang", "x")).toBeNull();
  });
});

describe("sertifikat", () => {
  it("nomor berurutan dan hash peka perubahan", () => {
    expect(nomorSertifikat(2027, 7)).toBe("CERT/SDM/2027/00007");
    const c = { nomor: "CERT/SDM/2027/00001", nama: "Budi", judulAcara: "K3", tanggalAcara: new Date("2027-01-01") };
    expect(hashSertifikat(c)).toBe(hashSertifikat({ ...c }));
    expect(hashSertifikat(c)).not.toBe(hashSertifikat({ ...c, nama: "Budi S" }));
  });
});

describe("lain-lain", () => {
  it("rata-rata rating", () => {
    expect(rataRating([])).toBeNull();
    expect(rataRating([5, 4, 4])).toBe(4.3);
  });
  it("jam tenang melewati tengah malam", () => {
    expect(dalamJamTenang(23, 21, 6)).toBe(true);
    expect(dalamJamTenang(3, 21, 6)).toBe(true);
    expect(dalamJamTenang(12, 21, 6)).toBe(false);
    expect(dalamJamTenang(12, null, null)).toBe(false);
  });
});
