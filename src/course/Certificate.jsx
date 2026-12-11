import { useRef, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { formatDate } from './cp-data.js';

export function CertificateSheet({ cert }) {
  return (
    <div className="cp-cert" role="img" aria-label={`${cert.full_name} — ${cert.program_title} sertifikati`}>
      <div className="in">
        <div className="brand">UpCourse Uz</div>
        <h2>Sertifikat</h2>
        <div className="meta">Ushbu sertifikat quyidagi shaxsga beriladi</div>
        <div className="name">{cert.full_name}</div>
        <div className="meta">kursni muvaffaqiyatli tugatgani uchun</div>
        <div className="course">“{cert.program_title}”</div>
        <div className="meta">Yakuniy natija: {cert.score}% · Berilgan sana: {formatDate(cert.issued_at)}</div>
        <div className="meta cp-mono">Tekshirish kodi: {cert.code}</div>
      </div>
    </div>
  );
}

/* Sertifikatni PNG sifatida chizib yuklab olish (tashqi kutubxonasiz) */
function drawPng(cert) {
  const W = 1754; const H = 1240;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#33489F'; g.lineWidth = 26; g.strokeRect(13, 13, W - 26, H - 26);
  g.strokeStyle = '#E8604A'; g.lineWidth = 3; g.strokeRect(54, 54, W - 108, H - 108);
  g.textAlign = 'center'; g.fillStyle = '#D4503A'; g.font = '600 30px system-ui, sans-serif';
  g.fillText('U P C O U R S E   U Z', W / 2, 190);
  g.fillStyle = '#33489F'; g.font = '700 112px Georgia, serif'; g.fillText('Sertifikat', W / 2, 330);
  g.fillStyle = '#556079'; g.font = '32px system-ui, sans-serif'; g.fillText('Ushbu sertifikat quyidagi shaxsga beriladi', W / 2, 430);
  g.fillStyle = '#172033'; g.font = '700 86px Georgia, serif'; g.fillText(cert.full_name, W / 2, 560, W - 300);
  g.strokeStyle = '#E8604A'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 420, 595); g.lineTo(W / 2 + 420, 595); g.stroke();
  g.fillStyle = '#556079'; g.font = '32px system-ui, sans-serif'; g.fillText('kursni muvaffaqiyatli tugatgani uchun', W / 2, 670);
  g.fillStyle = '#172033'; g.font = '700 54px system-ui, sans-serif';
  const title = `“${cert.program_title}”`;
  g.fillText(title.length > 54 ? `${title.slice(0, 52)}…”` : title, W / 2, 770, W - 280);
  g.fillStyle = '#556079'; g.font = '30px system-ui, sans-serif';
  g.fillText(`Yakuniy natija: ${cert.score}%  ·  Berilgan sana: ${formatDate(cert.issued_at)}`, W / 2, 880);
  g.font = '28px ui-monospace, Menlo, monospace'; g.fillText(`Tekshirish kodi: ${cert.code}`, W / 2, 1010);
  g.font = '24px system-ui, sans-serif'; g.fillText(`${window.location.origin}/?sertifikat=${cert.code}`, W / 2, 1060);
  return canvas;
}

export function CertificateActions({ cert }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/?sertifikat=${cert.code}`;
  const timer = useRef(null);
  const download = () => {
    const a = document.createElement('a');
    a.href = drawPng(cert).toDataURL('image/png');
    a.download = `sertifikat-${cert.code}.png`;
    a.click();
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(false), 2000); } catch { window.prompt('Havolani nusxalang', link); }
  };
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
      <button type="button" className="cp-btn primary" onClick={download}><Download size={17} /> PNG yuklab olish</button>
      <button type="button" className="cp-btn" onClick={copy}>{copied ? <Check size={17} /> : <Copy size={17} />} {copied ? 'Nusxalandi' : 'Tekshirish havolasini nusxalash'}</button>
    </div>
  );
}

