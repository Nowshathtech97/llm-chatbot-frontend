// Application-wide constants

export const STORAGE_KEYS = {
  token: 'cf_access_token',
  user: 'cf_user',
  theme: 'cf_theme',
};

export const APP_NAME = 'CashFlow AI';
export const APP_TAGLINE = 'Intelligence That Moves With You';
export const APP_WELCOME_SUB =
  'Your intelligent assistant, ready to help you think, create and solve problems.';

// Confirmed from backend config (spring.ai.google.genai.chat.model)
export const MODEL_LABEL = 'Google Gemini';

// Conversation list page size (backend allows 1..100)
export const CONVERSATION_PAGE_SIZE = 50;

export const DAY_GROUP_LABELS = {
  today: 'Today',
  yesterday: 'Yesterday',
  week: 'Previous 7 Days',
  older: 'Older',
};

export const SUGGESTED_PROMPTS = [
  {
    id: 'write-code',
    icon: 'Code2',
    title: 'Write Code',
    text: 'Write clean, professional code for a task I describe.',
  },
  {
    id: 'explain',
    icon: 'GraduationCap',
    title: 'Explain Concepts',
    text: 'Explain a complex concept in simple, clear terms.',
  },
  {
    id: 'ideas',
    icon: 'Lightbulb',
    title: 'Generate Ideas',
    text: 'Generate creative ideas for my next project.',
  },
  {
    id: 'summarize',
    icon: 'ScrollText',
    title: 'Summarize Content',
    text: 'Summarize a piece of content into key points.',
  },
];
