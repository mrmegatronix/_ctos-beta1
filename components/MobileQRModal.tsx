import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  RiCloseLine,
  RiSmartphoneLine,
  RiFileCopyLine,
  RiCheckLine,
  RiPrinterLine,
  RiExternalLinkLine,
} from '@remixicon/react';

interface MobileQRModalProps {
  title: string;
  subtitle: string;
  moduleParam: 'stock' | 'menus' | 'transport' | 'calendar';
  extraParams?: string;
  onClose: () => void;
}

export const MobileQRModal: React.FC<MobileQRModalProps> = ({
  title,
  subtitle,
  moduleParam,
  extraParams = '',
  onClose,
}) => {
  const defaultOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'http://192.168.1.97:5173';
  const defaultPath =
    typeof window !== 'undefined' ? window.location.pathname : '/';

  const [hostOverride, setHostOverride] = useState(
    defaultOrigin.includes('localhost') || defaultOrigin.includes('127.0.0.1')
      ? 'http://192.168.1.97:5173'
      : defaultOrigin
  );
  const [copied, setCopied] = useState(false);

  const cleanBase = hostOverride.replace(/\/+$/, '');
  const cleanPath = defaultPath === '/' ? '' : defaultPath.replace(/\/+$/, '');
  const qrUrl = `${cleanBase}${cleanPath}/?module=${moduleParam}&mobile=1${extraParams ? `&${extraParams}` : ''}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-card text-card-foreground border border-border rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
              <RiSmartphoneLine className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-foreground truncate">{title}</h3>
              <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <RiCloseLine className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center text-center space-y-4">
          <div className="p-4 bg-white rounded-2xl shadow-inner border border-slate-200">
            <QRCodeSVG value={qrUrl} size={210} level="M" includeMargin={false} />
          </div>

          <div className="w-full space-y-2 text-left">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              Device / LAN Host URL
            </label>
            <input
              type="text"
              value={hostOverride}
              onChange={(e) => setHostOverride(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-xs font-mono text-foreground outline-none focus:border-primary"
              placeholder="http://192.168.1.97:5173"
            />
            <div className="text-[11px] font-mono text-muted-foreground bg-muted/60 px-3 py-2 rounded-lg border border-border break-all">
              {qrUrl}
            </div>
          </div>

          <div className="w-full grid grid-cols-3 gap-2 pt-1">
            <button
              onClick={handleCopy}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted hover:bg-muted/80 text-xs font-semibold text-foreground transition-colors"
            >
              {copied ? <RiCheckLine className="w-3.5 h-3.5 text-emerald-500" /> : <RiFileCopyLine className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <a
              href={qrUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted hover:bg-muted/80 text-xs font-semibold text-foreground transition-colors"
            >
              <RiExternalLinkLine className="w-3.5 h-3.5" />
              <span>Open</span>
            </a>
            <button
              onClick={() => window.print()}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition-colors"
            >
              <RiPrinterLine className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
