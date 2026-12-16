export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {})
  const isForm = options.body instanceof FormData
  if (options.body && !isForm && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    credentials: 'same-origin'
  })

  if (response.status === 204) return null
  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('The server returned an invalid response.')
  }
  if (!response.ok) {
    const error = new Error(payload.error || `Request failed (${response.status}).`)
    error.status = response.status
    throw error
  }
  return payload
}
