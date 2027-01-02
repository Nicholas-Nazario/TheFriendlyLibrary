const {spawnSync} = require('node:child_process')
const {readFileSync} = require('node:fs')
const {createInterface} = require('node:readline/promises')

function run(command, args, input) {
  const result = spawnSync(command, args, {input, stdio:[input ? 'pipe' : 'inherit','inherit','inherit']})
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(command+' '+args[0]+' failed. Review the output before retrying.')
}

async function deploy() {
  const [app,region] = process.argv.slice(2)
  if (!region || !/^[a-z0-9]{3}$/.test(region) || !app || !/^[a-z0-9][a-z0-9-]*$/.test(app)) throw Error('Usage: npm run deploy:fly -- APP_NAME REGION')
  const origin = 'https://'+app+'.fly.dev'
  const target = ['-a',app]
  run('fly',['config','validate',...target])
  process.env.APP_ORIGIN = origin
  run(process.execPath,['check.js'])
  const settings = {
    APP_ORIGIN:origin,
    MEMBERS_YAML:readFileSync(process.env.MEMBERS_PATH || 'members.yaml').toString('base64')
  }
  for (const key of ['HARDCOVER_API_TOKEN','HARDCOVER_CLIENT_ID','HARDCOVER_CLIENT_SECRET','SESSION_SECRET',
    'LIBRARY_NAME','LIBRARY_TIME_ZONE','CATALOG_REFRESH_MINUTES','INBOX_RETENTION_DAYS']) {
    if (process.env[key]) settings[key] = process.env[key]
  }
  const input = Object.entries(settings).map(([key,value]) => {
    if (/["\\\r\n]/.test(value)) throw Error('Unsupported quote, backslash or newline in '+key)
    return key+'="'+value+'"'
  }).join('\n')+'\n'
  console.log('Register '+origin+'/auth/hardcover/callback at https://hardcover.app/account/api')
  console.log('This updates the roster, credentials and settings on '+app+' and deploys this checkout. Fly charges may apply.')
  const rl = createInterface({input:process.stdin,output:process.stdout})
  try {
    if (await rl.question('Type the app name to deploy: ') !== app) throw Error('Deployment cancelled.')
  } finally { rl.close() }
  run('fly',['secrets','import','--stage',...target],input)
  run('fly',['deploy','--ha=false','--primary-region',region,...target])
  console.log('Verify '+origin+'/ready then sign in at '+origin)
}
deploy().catch(error => {console.error(error.message); process.exitCode = 1})
