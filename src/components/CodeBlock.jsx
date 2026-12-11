import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/**
 * Code block wrapper with a language label and a copy-to-clipboard button.
 * `children` is the highlighted <code> element produced by rehype-highlight;
 * `rawText` is the plain source used for copying.
 */
export default function CodeBlock({ language, rawText, children }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawText ?? '');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard not available in this context */
    }
  }

  return (
    <div className="code-block">
      <div className="code-block-head">
        <span className="code-lang">{language || 'code'}</span>
        <button
          type="button"
          className={`copy-btn ${copied ? 'copied' : ''}`}
          onClick={handleCopy}
          aria-label="Copy code"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
}
