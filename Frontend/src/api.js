const API = '/api/v1'

function notifyAuthenticationExpired(path, status) {
  const publicAuthPaths = ['/auth/login', '/auth/register', '/auth/logout']
  if (
    status === 401
    && !publicAuthPaths.includes(path)
    && typeof window !== 'undefined'
  ) {
    window.dispatchEvent(new Event('unisphere:unauthorized'))
  }
}

export async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) }

  let body = options.body
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(body)
  }

  const res = await fetch(`${API}${path}`, {
    method: options.method || 'GET',
    headers,
    body,
    credentials: 'include',
  })

  let data
  try {
    data = await res.json()
  } catch {
    data = {}
  }

  notifyAuthenticationExpired(path, res.status)

  if (!res.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message || `Request failed (${res.status})`
    const error = new Error(message)
    error.status = res.status
    error.data = data
    throw error
  }

  return data
}

export async function getRaw(path) {
  const res = await fetch(`${API}${path}`, {
    credentials: 'include',
  })
  notifyAuthenticationExpired(path, res.status)
  if (!res.ok) {
    throw new Error(`Request failed (${res.status})`)
  }
  const blob = await res.blob()
  return URL.createObjectURL(blob)
}

export async function getCaptcha() {
  const res = await fetch(`${API}/auth/captcha?t=${Date.now()}`, {
    method: 'GET',
    headers: {
      Accept: 'image/svg+xml, text/plain, */*',
    },
    credentials: 'include',
    cache: 'no-store',
  })

  if (!res.ok) {
    throw new Error(`Failed to load captcha (${res.status})`)
  }

  return await res.text()
}

export const api = {
  get: (path) => request(path),
  post: (path, body, headers) => request(path, { method: 'POST', body, headers }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: (path, file, field = 'file') => {
    const data = new FormData()
    data.append(field, file)
    return request(path, { method: 'POST', body: data })
  },
  getCaptcha,
}
