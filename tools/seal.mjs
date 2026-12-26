import { randomBytes, webcrypto } from 'node:crypto'
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  renameSync,
  readdirSync,
  unlinkSync,
} from 'node:fs'
import { resolve, extname, sep } from 'node:path'

const folder = resolve('private')
const output = resolve('public/gift')
const read = (file) => readFileSync(resolve(folder, file))
const json = (file) =>
  JSON.parse(
    read(file)
      .toString()
      .replace(/^\uFEFF/, ''),
  )
const letter = json('letter.json')
const photos = json('photos.json').filter((item) => item.file)
const music = json('music.json')
const access = resolve(folder, 'access.txt')
if (!existsSync(access)) writeFileSync(access, randomBytes(32).toString('base64url'), { flag: 'wx' })
const bytes = Buffer.from(read('access.txt').toString().trim(), 'base64url')
if (bytes.length !== 32) throw new Error('Проверьте private/access.txt')
const key = await webcrypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt'])
const files = new Map()
const types = {
  '.mp3': 'audio/mpeg',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
}

async function encrypt(data) {
  const iv = randomBytes(12)
  const cipher = await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)
  return Buffer.concat([iv, Buffer.from(cipher)])
}

async function protect({ file, ...settings }) {
  const type = types[extname(file).toLowerCase()]
  if (!type || !resolve(folder, file).startsWith(folder + sep))
    throw new Error('Проверьте файл ' + file)
  const id = randomBytes(12).toString('hex')
  files.set(id, await encrypt(read(file)))
  return { ...settings, id, type }
}
const content = { letter, photos: await Promise.all(photos.map(protect)), music: null }
if (music.file && existsSync(resolve(folder, music.file))) content.music = await protect(music)
files.set('index', await encrypt(Buffer.from(JSON.stringify(content))))
mkdirSync(output, { recursive: true })
// Write the new manifest last so an interrupted update keeps the old gift usable.
for (const [id, data] of files) {
  const dest = resolve(output, id + '.bin')
  writeFileSync(dest + '.tmp', data)
  renameSync(dest + '.tmp', dest)
}
for (const name of readdirSync(output)) {
  if (/^[0-9a-f]{24}\.bin$/.test(name) && !files.has(name.slice(0, -4)))
    unlinkSync(resolve(output, name))
}
console.log('Готово. Фото —', photos.length, 'Музыка —', !!content.music)
