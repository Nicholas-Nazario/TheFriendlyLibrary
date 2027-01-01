const {readFileSync, writeFileSync} = require('node:fs')
const {randomBytes} = require('node:crypto')

function createFile(path, contents) {
  try {
    writeFileSync(path, contents, {flag: 'wx', mode: 0o600})
    console.log('Created '+path)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    console.log('Keeping existing '+path)
  }
}

const template = readFileSync('.env.example', 'utf8')
const secret = randomBytes(32).toString('hex')
createFile('.env', template.replace('SESSION_SECRET=', 'SESSION_SECRET='+secret))
createFile('members.yaml', readFileSync('members.example.yaml'))
console.log('Edit .env and members.yaml using docs/setup.md, then run npm run check.')
