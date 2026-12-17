import { useState } from 'react';
import { Button } from './Buttons';

/**
 * A code to type somewhere else (a shop's discount code), with a button that copies it. The
 * button says when it worked; if the browser refuses the clipboard it says so, and the code is
 * still there to read. The status is announced politely.
 */
export function CopyCode({
  code,
  labels,
  copy = (text: string) => navigator.clipboard.writeText(text),
}: {
  code: string;
  labels: { copy: string; copied: string; failed: string };
  /** For tests; the clipboard otherwise. */
  copy?: (text: string) => Promise<void>;
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const onCopy = async () => {
    try {
      await copy(code);
      setState('copied');
    } catch {
      setState('failed');
    }
  };
  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-heading border-2 border-dashed border-current px-3 py-1.5 text-lg font-extrabold tracking-[0.12em]">
          {code}
        </span>
        <Button type="button" variant="primary" size="sm" onClick={() => void onCopy()}>
          {state === 'copied' ? labels.copied : labels.copy}
        </Button>
      </div>
      <p role="status" className="font-body text-sm">
        {state === 'failed' ? labels.failed : ''}
      </p>
    </div>
  );
}

CopyCode.displayName = 'CopyCode';
