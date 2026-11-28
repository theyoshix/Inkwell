/**
 * Provider-agnostic chat interface. Every backend (local or cloud) implements
 * `streamChat`, so the rest of the app never knows which one is in use.
 */
/** One chat message in the common format; providers translate it as needed. */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** A chat completion request. */
export interface ChatRequest {
  messages: ChatMessage[]
  temperature?: number
  maxTokens?: number
  /** Aborts the HTTP request and ends the stream. */
  signal?: AbortSignal
}

/** Wire protocol. `openai-compatible` covers LM Studio, Ollama, KoboldCpp, OpenRouter, Groq and most others. */
export type ProviderKind = 'openai-compatible' | 'anthropic'

/** Connection settings for one model. */
export interface ProviderConfig {
  kind: ProviderKind
  /** e.g. http://localhost:1234/v1 (LM Studio), http://localhost:11434/v1 (Ollama). */
  baseUrl: string
  model: string
  /** Held in memory; persisted in the OS keychain per server host (see aiStore), never in files. */
  apiKey?: string
}

/** A backend that can stream chat completions. Add a new protocol by implementing this. */
export interface ChatProvider {
  /** Yields text chunks as they arrive. */
  streamChat(req: ChatRequest): AsyncGenerator<string, void, unknown>
}
