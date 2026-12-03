import { memo, useEffect, useState } from "react";
import QRCode from "qrcode";

export const RealQr = memo(function RealQr({
  url,
  size = 140,
}: {
  url: string;
  size?: number;
}) {
  const [src, setSrc] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: size * 2,
      margin: 1,
      color: { dark: "#0A1424", light: "#FFFFFF" },
      errorCorrectionLevel: "M",
    })
      .then((dataUrl) => {
        if (active) setSrc(dataUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [url, size]);

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-xl bg-[#EEF3F6]"
        aria-label="Loading QR code"
      />
    );
  }

  return (
    <img
      src={src}
      alt={`QR code for ${url}`}
      width={size}
      height={size}
      className="block rounded-lg"
      style={{ width: size, height: size }}
    />
  );
});

export async function downloadQrPng(url: string, filename: string) {
  const dataUrl = await QRCode.toDataURL(url, {
    width: 1024,
    margin: 2,
    color: { dark: "#0A1424", light: "#FFFFFF" },
    errorCorrectionLevel: "H",
  });
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}
