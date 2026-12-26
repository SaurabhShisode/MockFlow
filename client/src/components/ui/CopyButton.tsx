import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { notify } from '../../lib/prefs';

interface CopyButtonProps {
  text: string;
  label?: string;
  className?: string;
}

const CopyButton = ({ text, label = 'Copy', className = 'btn btn-line min-h-9 px-3 text-sm' }: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      notify.error('Your browser blocked the copy. Select the text and copy it instead.');
    }
  };

  return (
    <button type="button" onClick={copy} className={className}>
      {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </button>
  );
};

export default CopyButton;
