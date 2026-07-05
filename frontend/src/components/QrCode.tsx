import { QRCodeSVG } from "qrcode.react";
import "./QrCode.css";

export function QrCode({ value }: { value: string }) {
  return (
    <div className="qr-card">
      <div className="qr-card__frame">
        <QRCodeSVG value={value} size={188} bgColor="#ffffff" fgColor="#0b0b0b" />
      </div>
      <div className="qr-card__hint">スマホでスキャンして参加</div>
    </div>
  );
}
