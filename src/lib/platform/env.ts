/** True when running inside the Tauri shell rather than a plain browser tab. */
export const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
