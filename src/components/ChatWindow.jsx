import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Code2,
  GraduationCap,
  Lightbulb,
  ScrollText,
  Sparkles,
} from 'lucide-react';

import { APP_NAME, APP_WELCOME_SUB, SUGGESTED_PROMPTS } from '../utils/constants';
import ChatMessage from './ChatMessage';
import Logo from './Logo';
import { Spinner } from './LoadingIndicator';

const PROMPT_ICONS = { Code2, GraduationCap, Lightbulb, ScrollText, BarChart3 };

function WelcomeScreen({ onSuggestion }) {
  return (
    <div className="welcome">
      <div className="welcome-inner">
        <span className="welcome-logo">
          <Logo size={40} />
        </span>
        <h1>
          Welcome to <span className="text-gradient">{APP_NAME}</span>
        </h1>
        <p className="welcome-sub">{APP_WELCOME_SUB}</p>

        <div className="prompt-grid">
          {SUGGESTED_PROMPTS.map((prompt) => {
            const Icon = PROMPT_ICONS[prompt.icon] || Sparkles;
            return (
              <button
                key={prompt.id}
                type="button"
                className="prompt-card"
                onClick={() => onSuggestion(prompt.text)}
              >
                <span className="prompt-icon">
                  <Icon size={18} />
                </span>
                <span className="prompt-card-title">{prompt.title}</span>
                <span className="prompt-card-desc">{prompt.text}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ChatWindow({
  messages,
  loading,
  loadingError,
  onRetry,
  user,
  onSuggestion,
  conversationActive,
}) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  if (loading) {
    return (
      <div className="chat-body">
        <div className="state-block">
          <Spinner size={30} />
          <p>Loading conversation…</p>
        </div>
      </div>
    );
  }

  if (loadingError) {
    return (
      <div className="chat-body">
        <div className="state-block">
          <span className="state-icon" style={{ color: 'var(--danger)' }}>
            <AlertTriangle size={26} />
          </span>
          <h3>Couldn&apos;t load this conversation</h3>
          <p>{loadingError}</p>
          <button type="button" className="btn btn-ghost" onClick={onRetry}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (messages.length === 0 && !conversationActive) {
    return (
      <div className="chat-body">
        <WelcomeScreen onSuggestion={onSuggestion} />
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="chat-body">
        <div className="state-block">
          <span className="state-icon">
            <Sparkles size={26} />
          </span>
          <h3>This conversation is empty</h3>
          <p>Send the first message to get started.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-body">
      <div className="message-list">
        {messages.map((message) => (
          <ChatMessage key={message.id} message={message} user={user} />
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
}
