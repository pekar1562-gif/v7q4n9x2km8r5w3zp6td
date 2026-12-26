import { readFileSync } from 'node:fs'

const account = process.argv[2]
const repo = process.argv[3] || 'v7q4n9x2km8r5w3zp6td'
if (!/^[a-z0-9][a-z0-9-]*$/i.test(account || '') || !/^[a-z0-9_-]+$/i.test(repo)) {
  throw new Error('Укажите логин GitHub и название репозитория')
}
const token = readFileSync('private/access.txt', 'utf8').trim()
console.log('https://' + account.toLowerCase() + '.github.io/' + repo + '/#' + token)
