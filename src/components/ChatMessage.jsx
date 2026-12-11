import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

import { formatMessageTime } from '../utils/formatDate';
import Logo from './Logo';
import MarkdownRenderer from './MarkdownRenderer';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ChatMessage({ message, user }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.content ?? '');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className={`message-row ${isUser ? 'user' : 'assistant'}`}>
      <div className="msg-avatar" aria-hidden="true">
        {isUser ? getInitials(user?.fullName) : <Logo size={20} />}
      </div>

      <div className="msg-content">
        <div className="bubble">
          {message.pending ? (
            <div className="thinking" role="status" aria-label="CashFlow AI is thinking">
              <span />
              <span />
              <span />
            </div>
          ) : isUser ? (
            message.content
          ) : message.failed ? (
            <span style={{ color: 'var(--danger)' }}>{message.content}</span>
          ) : (
            <MarkdownRenderer content={message.content} />
          )}
        </div>

        {!message.pending && (
          <div className="msg-meta">
            {message.timestamp ? <span>{formatMessageTime(message.timestamp)}</span> : null}
            {message.content ? (
              <div className="msg-actions">
                <button
                  type="button"
                  className="msg-action-btn"
                  onClick={handleCopy}
                  aria-label="Copy message"
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
