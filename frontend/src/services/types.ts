export type Tone = "professional" | "friendly" | "formal" | "short";
export type ReplyLength = "short" | "medium" | "detailed";
export type Language = "hindi" | "french" | "german" | "spanish";

export interface EmailContext {
  sender?: string;
  subject?: string;
  body: string;
  thread?: string[] | null;
}

export interface GenerateReplyRequest {
  email: EmailContext;
  tone: Tone;
  length: ReplyLength;
  regenerate?: boolean;
}

export interface GenerateReplyResponse {
  reply: string;
  tone: Tone;
  length: ReplyLength;
}

export interface ImproveRequest {
  draft: string;
  email?: EmailContext | null;
}

export interface ImproveResponse {
  improved_draft: string;
}

export interface SummarizeRequest {
  email: EmailContext;
}

export interface SummarizeResponse {
  summary: string;
  important_points: string[];
  action_items: string[];
}

export interface ExplainRequest {
  email: EmailContext;
  reply: string;
}

export interface ExplainResponse {
  detected_tone: string;
  intent: string;
  reasoning: string;
  response_strategy: string;
}

export interface TranslateRequest {
  text: string;
  target_language: Language;
}

export interface TranslateResponse {
  translated_text: string;
  target_language: Language;
}

export interface ApiErrorPayload {
  error: true;
  message: string;
  status_code: number;
}
