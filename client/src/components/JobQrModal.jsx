import React, { useEffect, useRef, useState } from 'react';
import { X, Download, Printer, Copy, Check, RefreshCw, QrCode, Sparkles, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { drawJobQrEmblem, drawJobQrFlyer } from '../utils/jobQrRenderer';

export default function JobQrModal({ job, employer, onClose, onTokenRotated }) {
  const { language } = useLanguage();
  const [mode, setMode] = useState('emblem'); // 'emblem' (exact squircle QR) | 'flyer' (printable Scan Me poster)
  const [qrToken, setQrToken] = useState(job?.qr_token || '');
  const [qrScans, setQrScans] = useState(job?.qr_scans || 0);
  const [rotating, setRotating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const canvasRef = useRef(null);

  // Close on Escape key
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Ensure older jobs without a token get one automatically
  useEffect(() => {
    if (!job?.id || qrToken) return;
    let active = true;
    (async () => {
      try {
        const res = await api.post(`/jobs/${job.id}/qr/rotate`);
        if (active && res?.qr_token) {
          setQrToken(res.qr_token);
          setQrScans(res.qr_scans || 0);
          if (onTokenRotated) onTokenRotated(job.id, res.qr_token, res.qr_scans || 0);
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not generate QR code.');
      }
    })();
    return () => { active = false; };
  }, [job?.id, qrToken, onTokenRotated]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://akazi.rw';
  const qrUrl = qrToken ? `${origin}/api/q/${qrToken}` : '';

  useEffect(() => {
    if (!qrUrl || !canvasRef.current) return;
    try {
      if (mode === 'flyer') {
        drawJobQrFlyer(canvasRef.current, {
          targetUrl: qrUrl,
          title: job?.title,
          companyName: employer?.company_name || job?.company_name,
          location: job?.location,
          isVerified: !!employer?.is_verified,
          language,
        });
      } else {
        drawJobQrEmblem(canvasRef.current, qrUrl, 1024);
      }
    } catch (err) {
      console.error('QR render error:', err);
      setError('Failed to render QR graphic.');
    }
  }, [qrUrl, mode, job?.title, job?.company_name, job?.location, employer?.company_name, employer?.is_verified, language]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const slug = (job?.title || 'job')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'akazi-job';
    const link = document.createElement('a');
    link.download = `${slug}-${mode === 'flyer' ? 'flyer' : 'qr'}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const handlePrint = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const win = window.open('', '_blank', 'width=800,height=950');
    if (!win) return;
    win.document.write(`<!doctype html>
<html>
  <head>
    <title>${(job?.title || 'Job QR').replace(/</g, '&lt;')} · Akazi</title>
    <style>
      body { margin: 0; display: grid; place-items: center; min-height: 100vh; background: #fff; font-family: system-ui, sans-serif; }
      img { max-width: 92vw; max-height: 92vh; object-fit: contain; }
      @media print { body { margin: 0; } img { max-width: 100%; max-height: 100%; } }
    </style>
  </head>
  <body>
    <img src="${dataUrl}" onload="setTimeout(() => { window.focus(); window.print(); }, 150);" />
  </body>
</html>`);
    win.document.close();
  };

  const handleCopy = async () => {
    if (!qrUrl || !navigator.clipboard) return;
    await navigator.clipboard.writeText(qrUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRotate = async () => {
    if (!job?.id || rotating) return;
    setRotating(true);
    setError('');
    try {
      const res = await api.post(`/jobs/${job.id}/qr/rotate`);
      if (res?.qr_token) {
        setQrToken(res.qr_token);
        setQrScans(res.qr_scans || 0);
        if (onTokenRotated) onTokenRotated(job.id, res.qr_token, res.qr_scans || 0);
      }
    } catch (err) {
      setError(err.message || 'Failed to refresh QR link.');
    } finally {
      setRotating(false);
    }
  };

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 overflow-y-auto bg-zinc-950/70 backdrop-blur-xs flex items-start sm:items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-zinc-200 relative my-auto animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          title={language === 'rw' ? 'Funga' : 'Close'}
          className="sticky float-right top-0 z-10 -mt-1 -mr-1 p-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 hover:text-zinc-950 border border-zinc-200 rounded-full shadow-2xs transition cursor-pointer"
        >
          <X className="w-5 h-5 stroke-[2.25]" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-3 pr-8 mb-5">
          <div className="w-10 h-10 rounded-xl bg-emerald-950 text-amber-400 flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-zinc-950 truncate">
              {job?.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                {language === 'rw' ? 'Kode yizewe ya Akazi' : 'Secure Akazi QR'}
              </span>
              <span>•</span>
              <span>
                {language === 'rw'
                  ? `Yasikanwe inshuro ${qrScans}`
                  : `${qrScans} scan${qrScans === 1 ? '' : 's'}`}
              </span>
            </div>
          </div>
        </div>

        {/* Style Switcher: Exact Emblem QR vs Printable Scan Me Flyer */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-100 rounded-xl mb-5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('emblem')}
            className={`py-2 px-3 rounded-lg transition flex items-center justify-center gap-1.5 ${
              mode === 'emblem' ? 'bg-white text-zinc-950 shadow-2xs' : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>{language === 'rw' ? 'Kode ya QR gusa' : 'QR Emblem'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('flyer')}
            className={`py-2 px-3 rounded-lg transition flex items-center justify-center gap-1.5 ${
              mode === 'flyer' ? 'bg-white text-zinc-950 shadow-2xs' : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{language === 'rw' ? 'Ifishi ya "Sikana Hano"' : '"Scan Me" Poster'}</span>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        {/* QR Canvas Preview */}
        <div className="bg-zinc-50 border border-zinc-200/80 rounded-2xl p-5 flex flex-col items-center justify-center">
          {qrToken ? (
            <canvas
              ref={canvasRef}
              className={`max-w-full rounded-2xl ${mode === 'flyer' ? 'max-h-[360px] shadow-md' : 'w-64 h-64 sm:w-72 sm:h-72'}`}
            />
          ) : (
            <div className="w-64 h-64 grid place-items-center text-xs text-zinc-400">
              {language === 'rw' ? 'Birimo gukorwa...' : 'Generating secure QR...'}
            </div>
          )}

          {mode === 'emblem' && (
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#174334] text-white text-[11px] font-bold tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-[#EDB718]" />
              <span>{language === 'rw' ? 'SIKANA HANO · SABA AKAZI' : 'SCAN ME · APPLY NOW'}</span>
              <span className="w-2 h-2 rounded-full bg-[#EDB718]" />
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!qrToken}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#174334] hover:bg-[#113327] disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>{language === 'rw' ? 'Bika PNG' : 'Download PNG'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={!qrToken}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-zinc-200 hover:bg-zinc-50 disabled:opacity-50 text-zinc-800 text-xs font-semibold rounded-xl transition"
          >
            <Printer className="w-4 h-4" />
            <span>{language === 'rw' ? 'Sohora / Print' : 'Print'}</span>
          </button>
        </div>

        {/* Link copy + security rotate */}
        <div className="mt-3 flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 text-[11px]">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!qrToken}
            className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-zinc-950 font-medium truncate"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
            <span className="truncate">
              {copied
                ? (language === 'rw' ? 'Byakoporowe!' : 'QR link copied!')
                : (qrUrl || '—')}
            </span>
          </button>

          <button
            type="button"
            onClick={handleRotate}
            disabled={rotating}
            title={language === 'rw' ? 'Hindura kode nshya (ihagarika ishaje)' : 'Generate a new QR link (disables old prints)'}
            className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-950 font-semibold shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${rotating ? 'animate-spin' : ''}`} />
            <span>{language === 'rw' ? 'Vugurura' : 'Refresh link'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
