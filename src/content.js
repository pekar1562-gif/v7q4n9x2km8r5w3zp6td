const local = ['127.0.0.1', 'localhost'].includes(location.hostname)
const root = new URL('./gift/', location.href)
let key

async function decrypt(id) {
  const response = await fetch(new URL(id + '.bin', root))
  if (!response.ok) throw new Error('Недоступен файл')
  const data = new Uint8Array(await response.arrayBuffer())
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, key, data.subarray(12))
}

export async function unlock() {
  let token = location.hash.slice(1)
  if (local && !token) token = await fetch('./__local_letter').then((res) => res.text())
  if (!/^[\w-]{43}$/.test(token)) throw new Error('Нужна полная ссылка')
  const raw = atob(token.replace(/-/g, '+').replace(/_/g, '/'))
  key = await crypto.subtle.importKey(
    'raw',
    Uint8Array.from(raw, (c) => c.charCodeAt(0)),
    'AES-GCM',
    false,
    ['decrypt'],
  )
  return JSON.parse(new TextDecoder().decode(await decrypt('index')))
}

export async function loadMedia({ id, type }) {
  return new Blob([await decrypt(id)], { type })
}
