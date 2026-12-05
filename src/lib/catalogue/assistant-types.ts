import type { CatalogueState } from './types';

export const AI_PROTOCOLS = ['anthropic-messages', 'openai-responses', 'openai-chat'] as const;
export type AssistantProtocol = typeof AI_PROTOCOLS[number];
export const DEFAULT_AI_PROTOCOL = 'anthropic-messages' satisfies AssistantProtocol;
export const AI_PROTOCOL_INFO = {
  'anthropic-messages': { label: 'Claude Messages', origin: 'https://api.anthropic.com', endpoint: '/messages' },
  'openai-responses': { label: 'OpenAI Responses', origin: 'https://api.openai.com', endpoint: '/responses' },
  'openai-chat': { label: 'OpenAI Chat Completions', origin: 'https://api.openai.com', endpoint: '/chat/completions' },
} as const satisfies Record<AssistantProtocol, { label: string; origin: string; endpoint: string }>;
export const DEFAULT_AI_MODEL = 'claude-opus-5-5';
export const AI_ATTACHMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const;
export const AI_MAX_FILES = 4;
export const AI_MAX_FILE_BYTES = 2 * 1024 * 1024;
export const AI_MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
export const AI_MAX_MESSAGE = 3000;
export const AI_MAX_HISTORY = 8;

export type AssistantTurn = { role: 'user' | 'assistant'; text: string };
export type AssistantSource = { field: string; file: string; page: number | null; excerpt: string };
export type AssistantSettings = { configured: boolean; canConfigure: boolean; protocol: AssistantProtocol; baseUrl: string; model: string; version: string | null };
export type AssistantReply = {
  reply: string;
  sources: AssistantSource[];
  changed: string[];
  state?: CatalogueState;
  sku?: string;
  model?: string;
  missing?: string[];
};
