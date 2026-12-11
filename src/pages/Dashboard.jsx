import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import ChatHeader from '../components/ChatHeader';
import ChatWindow from '../components/ChatWindow';
import MessageInput from '../components/MessageInput';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import chatService from '../services/chatService';
import conversationService from '../services/conversationService';
import { APP_NAME, APP_TAGLINE, CONVERSATION_PAGE_SIZE } from '../utils/constants';
import { groupConversationsByDay } from '../utils/formatDate';

let messageIdCounter = 0;
function nextMessageId() {
  messageIdCounter += 1;
  return `m-${Date.now()}-${messageIdCounter}`;
}

/**
 * Maps a backend ConversationMessage ({ role, message, timestamp }) into the
 * shape the chat components render ({ id, role, content, timestamp }).
 */
function mapBackendMessages(conversationId, rawMessages) {
  const list = Array.isArray(rawMessages) ? rawMessages : [];
  return list.map((item, index) => ({
    id: `${conversationId}-${index}`,
    role: String(item?.role || 'assistant').toLowerCase(),
    content: item?.message ?? '',
    timestamp: item?.timestamp ?? null,
  }));
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  // Sidebar conversation list
  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [conversationsError, setConversationsError] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');

  // Active conversation + messages
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState('');

  // Composer
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // Layout
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Guards against out-of-order message loads when switching conversations fast.
  const loadSeqRef = useRef(0);

  // Guards against re-sending a prompt handed over from the Dashboard page.
  const seededPromptRef = useRef(false);

  useEffect(() => {
    document.title = `${APP_NAME} · ${APP_TAGLINE}`;
  }, []);

  const loadConversations = useCallback(
    async ({ nextPage = 0 } = {}) => {
      const isFirstPage = nextPage === 0;
      if (isFirstPage) setLoadingConversations(true);
      else setLoadingMore(true);

      try {
        const data = await conversationService.list({
          page: nextPage,
          size: CONVERSATION_PAGE_SIZE,
          sort: 'newest',
        });
        const items = Array.isArray(data?.conversations) ? data.conversations : [];

        setConversations((prev) => (isFirstPage ? items : [...prev, ...items]));
        setPage(Number.isFinite(data?.page) ? data.page : nextPage);
        setTotalPages(Number.isFinite(data?.totalPages) ? data.totalPages : 1);
        setConversationsError('');
      } catch (error) {
        setConversationsError(
          getErrorMessage(error, 'Unable to load your conversations.')
        );
      } finally {
        setLoadingConversations(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    loadConversations({ nextPage: 0 });
  }, [loadConversations]);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const loadMessages = useCallback(async (id) => {
    if (!id) return;

    const seq = (loadSeqRef.current += 1);
    setMessages([]);
    setMessagesError('');
    setLoadingMessages(true);

    try {
      const data = await conversationService.getMessages(id);
      if (seq !== loadSeqRef.current) return;
      setMessages(mapBackendMessages(id, data?.messages));
    } catch (error) {
      if (seq !== loadSeqRef.current) return;
      setMessagesError(
        getErrorMessage(error, 'Unable to load this conversation.')
      );
    } finally {
      if (seq === loadSeqRef.current) setLoadingMessages(false);
    }
  }, []);

  const handleSelectConversation = useCallback(
    (conversation) => {
      const id = conversation?.conversationId;
      if (!id) return;

      closeMobile();
      if (id === activeId) return;

      setActiveId(id);
      loadMessages(id);
    },
    [activeId, closeMobile, loadMessages]
  );

  const handleRetryMessages = useCallback(() => {
    if (activeId) loadMessages(activeId);
  }, [activeId, loadMessages]);

  const handleNewChat = useCallback(() => {
    loadSeqRef.current += 1;
    setActiveId(null);
    setMessages([]);
    setMessagesError('');
    setLoadingMessages(false);
    setInput('');
    setMobileOpen(false);
  }, []);

  const refreshConversations = useCallback(async () => {
    try {
      const data = await conversationService.list({
        page: 0,
        size: CONVERSATION_PAGE_SIZE,
        sort: 'newest',
      });
      const items = Array.isArray(data?.conversations) ? data.conversations : [];
      setConversations(items);
      setPage(Number.isFinite(data?.page) ? data.page : 0);
      setTotalPages(Number.isFinite(data?.totalPages) ? data.totalPages : 1);
      setConversationsError('');
    } catch {
      /* Silent — the list simply keeps its previous contents. */
    }
  }, []);

  const handleSend = useCallback(
    async (override) => {
      const text = (typeof override === 'string' ? override : input).trim();
      if (!text || sending) return;

      const targetConversationId = activeId;
      const userMessage = {
        id: nextMessageId(),
        role: 'user',
        content: text,
        timestamp: new Date().toISOString(),
      };
      const pendingId = nextMessageId();

      setMessages((prev) => [
        ...prev,
        userMessage,
        { id: pendingId, role: 'assistant', content: '', pending: true, timestamp: null },
      ]);
      setMessagesError('');
      setInput('');
      setSending(true);

      try {
        const data = await chatService.sendMessage({
          conversationId: targetConversationId,
          message: text,
        });

        const assistantMessage = {
          id: nextMessageId(),
          role: 'assistant',
          content: data?.response ?? '',
          timestamp: new Date().toISOString(),
        };

        setMessages((prev) =>
          prev.map((message) => (message.id === pendingId ? assistantMessage : message))
        );

        // A brand-new conversation was created by the backend on this turn.
        if (!targetConversationId && data?.conversationId) {
          setActiveId(data.conversationId);
        }

        await refreshConversations();
      } catch (error) {
        const errorText = getErrorMessage(error, 'Your message could not be sent.');

        // Roll back the optimistic turns and restore the composer text.
        setMessages((prev) =>
          prev.filter((message) => message.id !== pendingId && message.id !== userMessage.id)
        );
        setInput((current) => (current.trim() ? current : text));
        toast.error(errorText);
      } finally {
        setSending(false);
      }
    },
    [input, sending, activeId, refreshConversations, toast]
  );

  // A prompt handed over from the Dashboard home page (AI assistant card)
  // is sent automatically on arrival.
  useEffect(() => {
    const seeded = location.state?.prompt;
    if (!seeded || seededPromptRef.current) return;
    seededPromptRef.current = true;

    // Replace the history entry so a refresh or remount doesn't resend it.
    navigate(location.pathname, { replace: true });
    handleSend(seeded);
  }, [location.state, location.pathname, handleSend, navigate]);

  const handleDeleteConversation = useCallback(
    async (conversation) => {
      const id = conversation?.conversationId;
      if (!id) return;

      const label = conversation.title || 'this conversation';
      // eslint-disable-next-line no-alert
      const confirmed = window.confirm(
        `Delete “${label}”? This action cannot be undone.`
      );
      if (!confirmed) return;

      try {
        await conversationService.remove(id);
        setConversations((prev) => prev.filter((c) => c.conversationId !== id));
        if (id === activeId) handleNewChat();
        toast.success('Conversation deleted.');
      } catch (error) {
        toast.error(getErrorMessage(error, 'Unable to delete the conversation.'));
      }
    },
    [activeId, handleNewChat, toast]
  );

  const handleLoadMore = useCallback(() => {
    if (loadingMore) return;
    loadConversations({ nextPage: page + 1 });
  }, [loadingMore, page, loadConversations]);

  const handleOpenMobile = useCallback(() => {
    setCollapsed(false);
    setMobileOpen(true);
  }, []);

  const trimmedSearch = search.trim().toLowerCase();
  const filteredConversations = trimmedSearch
    ? conversations.filter((conversation) =>
        (conversation.title || '').toLowerCase().includes(trimmedSearch)
      )
    : conversations;
  const groups = groupConversationsByDay(filteredConversations);

  const activeConversation = conversations.find(
    (conversation) => conversation.conversationId === activeId
  );
  const headerTitle =
    activeConversation?.title || (activeId ? 'Conversation' : APP_NAME);

  return (
    <div
      className={[
        'app-shell',
        collapsed ? 'sidebar-collapsed' : '',
        mobileOpen ? 'sidebar-open' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        conversations={conversations}
        groups={groups}
        activeId={activeId}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onNewChat={handleNewChat}
        loading={loadingConversations}
        loadingMore={loadingMore}
        error={conversationsError}
        onRetry={() => loadConversations({ nextPage: 0 })}
        hasMore={page + 1 < totalPages}
        onLoadMore={handleLoadMore}
        search={search}
        onSearchChange={setSearch}
        user={user}
        onLogout={logout}
        onCloseMobile={closeMobile}
      />

      <main className="main-area">
        <ChatHeader
          title={headerTitle}
          onNewChat={handleNewChat}
          onOpenSidebar={handleOpenMobile}
        />

        <ChatWindow
          messages={messages}
          loading={loadingMessages}
          loadingError={messagesError}
          onRetry={handleRetryMessages}
          user={user}
          onSuggestion={setInput}
          conversationActive={Boolean(activeId)}
        />

        <MessageInput
          value={input}
          onChange={setInput}
          onSubmit={handleSend}
          sending={sending}
        />
      </main>
    </div>
  );
}
