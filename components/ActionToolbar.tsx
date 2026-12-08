import React from 'react';
import {
  RiPrinterLine,
  RiShareLine,
  RiSendPlaneLine,
  RiEditLine,
  RiMore2Line,
  RiRefreshLine,
} from '@remixicon/react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface ActionToolbarProps {
  onEdit?: () => void;
  onPrint?: () => void;
  onShare?: () => void;
  onSend?: () => void;
  onSync?: () => void;
  title?: string;
  isFohMode?: boolean;
}

const ActionToolbar: React.FC<ActionToolbarProps> = ({
  onEdit,
  onPrint,
  onShare,
  onSend,
  onSync,
  title,
  isFohMode,
}) => {
  const handlePrint = () => {
    if (onPrint) onPrint();
    else window.print();
  };

  const mailHref = `mailto:?subject=${encodeURIComponent((title || '') + ' Report')}`;

  if (isFohMode) {
    return (
      <div className="flex items-center gap-2 mb-6">
        <Button
          variant="outline"
          disabled={!onEdit}
          onClick={onEdit}
          title="Edit"
          className="flex flex-col h-auto py-2 px-3 gap-1 rounded-md"
        >
          <RiEditLine className="w-5 h-5" />
          <span className="text-xs font-semibold">Edit</span>
        </Button>
        <Button
          variant="outline"
          onClick={handlePrint}
          title="Print"
          className="flex flex-col h-auto py-2 px-3 gap-1 rounded-md"
        >
          <RiPrinterLine className="w-5 h-5" />
          <span className="text-xs font-semibold">Print</span>
        </Button>
        <Button
          variant="outline"
          disabled={!onShare}
          onClick={onShare}
          title="Share"
          className="flex flex-col h-auto py-2 px-3 gap-1 rounded-md"
        >
          <RiShareLine className="w-5 h-5" />
          <span className="text-xs font-semibold">Share</span>
        </Button>
        <Button
          variant="outline"
          onClick={onSend || (() => (window.location.href = mailHref))}
          title="Send"
          className="flex flex-col h-auto py-2 px-3 gap-1 rounded-md"
        >
          <RiSendPlaneLine className="w-5 h-5" />
          <span className="text-xs font-semibold">Send</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between mb-6 pb-4 border-b border-border">
      {title && <h2 className="font-heading text-2xl font-bold text-foreground">{title}</h2>}
      <div className="flex items-center gap-1.5">
        {onSync && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onSync}
            className="text-primary rounded-md"
            title="Sync with Google"
          >
            <RiRefreshLine className="w-4 h-4" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          disabled={!onEdit}
          onClick={onEdit}
          className="rounded-md"
          title="Edit"
        >
          <RiEditLine className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={handlePrint}
          className="rounded-md"
          title="Print"
        >
          <RiPrinterLine className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          disabled={!onShare}
          onClick={onShare}
          className="rounded-md"
          title="Share"
        >
          <RiShareLine className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onSend || (() => (window.location.href = mailHref))}
          className="rounded-md"
          title="Send"
        >
          <RiSendPlaneLine className="w-4 h-4" />
        </Button>
        <Separator orientation="vertical" className="h-4 mx-1" />
        <Button variant="ghost" size="icon" className="rounded-md" title="More options">
          <RiMore2Line className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

export default ActionToolbar;
