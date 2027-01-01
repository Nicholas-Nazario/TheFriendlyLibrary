const fs = require('node:fs')
const {createInterface} = require('node:readline/promises')
const {Writable} = require('node:stream')
const {randomBytes} = require('node:crypto')
const YAML = require('yaml')

async function wizard() {
  if (['.env','members.yaml'].some(file => fs.existsSync(file))) {
    throw Error('Existing setup found. Use npm run setup to fill missing files, then edit .env and members.yaml directly.')
  }
  if (!process.stdin.isTTY) throw Error('Run npm run wizard in an interactive terminal.')
  let hidden = false
  const output = new Writable({write(chunk, encoding, done) {
    if (hidden) done()
    else process.stdout.write(chunk, done)
  }})
  const rl = createInterface({input:process.stdin, output, terminal:true, historySize:0})
  async function ask(label, secret=false) {
    if (secret) process.stdout.write(label+' ')
    hidden = secret
    const answer = (await rl.question(secret ? '' : label+' ')).trim()
    hidden = false
    if (secret) console.log()
    return answer
  }
  try {
    const name = await ask('Library name [The Friendly Library]') || 'The Friendly Library'
    const username = (await ask('Your Hardcover username')).replace(/^@/,'')
    if (!username || /[\s@\/]/.test(username)) throw Error('Enter one username without the profile URL.')
    console.log('Create a list named Owned. Open https://hardcover.app/account/api for your token and Developer Apps.')
    console.log('Register a server-side web app at http://localhost:3000 with scopes read:me, read:library, read:library:private')
    console.log('Redirect URI http://localhost:3000/auth/hardcover/callback')
    console.log('Credential input is hidden. See docs/setup.md for help.')
    const settings = {
      LIBRARY_NAME:name,
      HARDCOVER_API_TOKEN:await ask('Personal access token',true),
      HARDCOVER_CLIENT_ID:await ask('Client ID',true),
      HARDCOVER_CLIENT_SECRET:await ask('Client secret',true),
      SESSION_SECRET:randomBytes(32).toString('hex')
    }
    let env = fs.readFileSync('.env.example','utf8')
    for (const [key,value] of Object.entries(settings)) {
      if (!value || /["\r\n]/.test(value)) throw Error('Enter a nonempty '+key+' without double quotes or line breaks.')
      env = env.replace(new RegExp('^'+key+'=.*$','m'), () => key+'="'+value+'"')
    }
    const options = {flag:'wx',mode:0o600}
    fs.writeFileSync('.env',env,options)
    fs.writeFileSync('members.yaml',YAML.stringify({members:[{username}]}),options)
    console.log('Created .env and members.yaml. Run npm run check, then npm start.')
  } finally {
    rl.close()
  }
}
wizard().catch(error => {console.error(error.message); process.exitCode = 1})
