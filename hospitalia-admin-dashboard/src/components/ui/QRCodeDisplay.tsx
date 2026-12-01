"use client";

import React, { useEffect, useState, useRef } from "react";
import QRCode from "qrcode";
import { Download, Copy, Check } from "lucide-react";
import { Button } from "./Button";

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  label?: string;
  showDownload?: boolean;
  showCopy?: boolean;
}

export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({
  value,
  size = 200,
  fgColor = "#18181B",
  bgColor = "#FFFFFF",
  label,
  showDownload = true,
  showCopy = true,
}) => {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    QRCode.toDataURL(
      value,
      {
        width: size * 2, // render high resolution for crisp display & download
        margin: 2,
        color: {
          dark: fgColor,
          light: bgColor,
        },
      },
      (err, url) => {
        if (!err && url) {
          setDataUrl(url);
        }
      }
    );
  }, [value, size, fgColor, bgColor]);

  const handleCopy = () => {
    if (typeof navigator !== "undefined") {
      navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `hospitalia-qr-${label ? label.replace(/\s+/g, "-").toLowerCase() : "code"}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl border border-zinc-200/80 shadow-soft">
      {dataUrl ? (
        <div className="relative p-2 bg-white rounded-xl shadow-inner border border-zinc-100 flex items-center justify-center">
          <img
            src={dataUrl}
            alt={label || "QR Code"}
            style={{ width: size, height: size }}
            className="rounded-lg object-contain"
          />
        </div>
      ) : (
        <div
          style={{ width: size, height: size }}
          className="bg-zinc-100 rounded-lg animate-pulse flex items-center justify-center text-xs text-zinc-400"
        >
          Generating QR...
        </div>
      )}

      {label && (
        <p className="mt-2.5 text-xs font-medium text-zinc-700 text-center line-clamp-1 max-w-[220px]">
          {label}
        </p>
      )}

      {(showDownload || showCopy) && (
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-zinc-100 w-full justify-center">
          {showCopy && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="text-xs h-8 px-2.5"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Copy URL</span>
                </>
              )}
            </Button>
          )}

          {showDownload && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleDownload}
              className="text-xs h-8 px-2.5"
            >
              <Download className="w-3.5 h-3.5 text-zinc-600" />
              <span>Download</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
