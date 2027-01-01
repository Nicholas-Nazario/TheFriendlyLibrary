async function check() {
  const {APP_ORIGIN, timeZone} = require('./config')
  new Intl.DateTimeFormat(undefined, {timeZone})
  console.log('Settings loaded. Checking the roster against Hardcover...')
  const {catalog} = require('./catalog')
  const {names, books} = await catalog((name, count) => {
    console.log('@'+name+' — '+count+(count === 1 ? ' book' : ' books'))
  })
  const count = Object.keys(names).length
  console.log('Catalog loaded: '+count+' '+(count === 1 ? 'member' : 'members')+', '+books.length+' distinct books.')
  console.log('Register this exact Hardcover redirect URI: '+APP_ORIGIN+'/auth/hardcover/callback')
  console.log('Run npm start and sign in to verify your OAuth credentials.')
}

check().catch(error => {
  console.error('Setup check failed: '+error.message)
  process.exitCode = 1
})
