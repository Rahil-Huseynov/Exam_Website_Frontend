import { toast } from "react-toastify"

let lastApiErrorAt = 0

/** The API client's own error toast. One toast per distinct message. */
export function toastApiError(message: string) {
  lastApiErrorAt = Date.now()
  toast.error(message, { toastId: `error:${message}`, autoClose: 6000 })
}

/**
 * Errors raised by components. Right after a failed request the API client has already
 * explained what happened, so the component's follow-up (usually generic) is dropped.
 */
export function toastComponentError(message: string) {
  const text = String(message || "").replace(/\s*\(Status: \d+\)?/g, "").trim()
  if (!text || Date.now() - lastApiErrorAt < 250) return
  toast.error(text, { toastId: `error:${text}` })
}
