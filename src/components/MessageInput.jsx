import { useEffect, useRef } from 'react';
import { ArrowUp } from 'lucide-react';

const MAX_LENGTH = 10000;
const MAX_HEIGHT = 220;

export default function MessageInput({ value, onChange, onSubmit, sending }) {
  const textareaRef = useRef(null);

  // Auto-resize the textarea to fit its content.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  }

  const remaining = MAX_LENGTH - value.length;
  const counterClass =
    remaining < 0 ? 'counter-over' : remaining < 500 ? 'counter-warn' : '';

  return (
    <div className="composer-wrap">
      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-input"
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value.slice(0, MAX_LENGTH))}
          onKeyDown={handleKeyDown}
          placeholder="Ask CashFlow AI anything..."
          rows={1}
          spellCheck
        />
        <button
          type="submit"
          className="send-btn"
          disabled={sending || !value.trim()}
          aria-label={sending ? 'Sending message' : 'Send message'}
        >
          <ArrowUp size={20} strokeWidth={2.4} />
        </button>
      </form>

      <div className="composer-foot">
        <span className="kbd">
          <span className="kbd-key">Enter</span> to send
          <span style={{ margin: '0 4px' }}>·</span>
          <span className="kbd-key">Shift</span>
          <span style={{ margin: '0 3px' }}>+</span>
          <span className="kbd-key">Enter</span> for a new line
        </span>
        <span className={counterClass}>
          {value.length.toLocaleString()} / {MAX_LENGTH.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
