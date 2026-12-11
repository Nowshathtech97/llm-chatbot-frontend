import { useRef, useState } from 'react';
import { MessageSquare, MoreVertical, Trash2 } from 'lucide-react';

import { useClickOutside } from '../hooks/useClickOutside';
import { formatConversationDate } from '../utils/formatDate';

export default function ConversationItem({ conversation, active, onSelect, onDelete }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef(null);

  useClickOutside(wrapRef, () => setMenuOpen(false), menuOpen);

  const dateLabel = formatConversationDate(
    conversation.updatedAt || conversation.createdAt
  );

  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(conversation);
    }
  }

  return (
    <div className="conversation-item-wrap" ref={wrapRef}>
      <div
        className={`conversation-item ${active ? 'is-active' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => onSelect(conversation)}
        onKeyDown={handleKeyDown}
        title={conversation.title || 'Untitled conversation'}
      >
        <MessageSquare size={16} className="conv-icon" />
        <span className="conv-content">
          <span className="conv-title">
            {conversation.title || 'Untitled conversation'}
          </span>
          {dateLabel ? <span className="conv-date">{dateLabel}</span> : null}
        </span>
        <span className="conv-actions">
          <button
            type="button"
            className="icon-btn icon-btn-xs"
            aria-label="Conversation options"
            onClick={(event) => {
              event.stopPropagation();
              setMenuOpen((open) => !open);
            }}
          >
            <MoreVertical size={15} />
          </button>
        </span>
      </div>

      {menuOpen ? (
        <div className="conv-menu" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onDelete(conversation);
            }}
          >
            <Trash2 size={15} />
            Delete conversation
          </button>
        </div>
      ) : null}
    </div>
  );
}
