/**
 * Provider-agnostic chat interface. Every backend (local or cloud) implements
 * `streamChat`, so the rest of the app never knows which one is in use.
 */
/** One chat message in the common format; providers translate it as needed. */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** A tool the model may call (native tool calling), described by a JSON Schema for its arguments. */
export interface ToolSpec {
  name: string
  description: string
  /** JSON Schema of an object: the call's arguments. */
  parameters: Record<string, unknown>
}

/** A tool call the model made: the tool's name and its parsed arguments. */
export interface ToolCall {
  name: string
  args: Record<string, unknown>
}

/** A chat completion request. */
export interface ChatRequest {
  messages: ChatMessage[]
  temperature?: number
  maxTokens?: number
  /** Aborts the HTTP request and ends the stream. */
  signal?: AbortSignal
  /** Tools the model may call. Calls arrive through `onToolCall`, not as text. */
  tools?: ToolSpec[]
  /** Each complete tool call, as it finishes streaming. Calls with unreadable arguments are skipped. */
  onToolCall?: (call: ToolCall) => void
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
  /**
   * How the companion asks to do things in the project (see toolSupport.ts):
   * the provider's own tool calling, a block of text in her reply, or
   * automatic (tool calling for cloud services known to do it well). Default 'auto'.
   */
  actions?: ActionsMode
  /**
   * How many tokens the model takes in at once, if the writer set it.
   * Unset: detected from a local server, or guessed (see context/window.ts).
   */
  contextWindow?: number
}

/** See `ProviderConfig.actions`. */
export type ActionsMode = 'auto' | 'tools' | 'text'

/** A backend that can stream chat completions. Add a new protocol by implementing this. */
export interface ChatProvider {
  /** Yields text chunks as they arrive. */
  streamChat(req: ChatRequest): AsyncGenerator<string, void, unknown>
}
