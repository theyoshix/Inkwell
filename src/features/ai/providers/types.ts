/**
 * Provider-agnostic chat interface. Every backend (local or cloud) implements
 * `streamChat`, so the rest of the app never knows which one is in use.
 */
/** One chat message in the common format; providers translate it as needed. */
export interface ChatMessage {
  /** `tool`: what came of a tool call the model made (`callId` says which). */
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  /** On an assistant message: the tool calls it made. */
  calls?: ToolCall[]
  /** On a tool message: the call it answers. */
  callId?: string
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
  /** Ties the call to its result when that's sent back. */
  id: string
  name: string
  args: Record<string, unknown>
  /** Its arguments couldn't be read (`args` is empty), so the model can be told. */
  unreadable?: true
}

/** How a reply ended. */
export interface ReplyEnd {
  /** It ran out of room (the model's window, or its limit) before it was finished. */
  cut: boolean
}

/** A chat completion request. */
export interface ChatRequest {
  messages: ChatMessage[]
  temperature?: number
  /**
   * The most tokens to write. Leave it out: a model that thinks first spends
   * them on thinking, and the reply stops short or never comes.
   */
  maxTokens?: number
  /**
   * False: answer straight away, for models that think first and servers that
   * let it be turned off (lists, checks and other work that thinking only slows).
   */
  think?: boolean
  /** Aborts the HTTP request and ends the stream. */
  signal?: AbortSignal
  /** Tools the model may call. Calls arrive through `onToolCall`, not as text. */
  tools?: ToolSpec[]
  /** Each complete tool call, once it has finished streaming. */
  onToolCall?: (call: ToolCall) => void
  /** The model has begun to write out a call to this tool (which can take a while: a whole scene, say). */
  onCalling?: (tool: string) => void
  /** The model is thinking before it answers (called as the thoughts arrive; they aren't part of the reply). */
  onThinking?: () => void
  /** The reply is over. */
  onEnd?: (end: ReplyEnd) => void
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
   * automatic (tool calling, and the block when the server turns tools down). Default 'auto'.
   */
  actions?: ActionsMode
  /** `off`: never let the model think before it answers. Default: in the chat only. */
  thinking?: 'off'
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
