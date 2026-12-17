import QRCode from "qrcode";

/** QR code dirender di server sebagai SVG (tanpa layanan eksternal). */
export async function Qr({ text, size = 168, label }: { text: string; size?: number; label: string }) {
  const svg = await QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  return <div role="img" aria-label={label} className="rounded-btn bg-white p-2" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg.replace("<svg ", '<svg width="100%" height="100%" ') }} />;
}
