const {DatabaseSync,backup} = require('node:sqlite')
const {openSync,closeSync} = require('node:fs')

async function snapshot(destination) {
  if (!destination) throw Error('Supply a new backup filename.')
  const source = new DatabaseSync(process.env.DB_PATH || 'library.sqlite',{readOnly:true})
  try {
    source.prepare('SELECT id FROM loans LIMIT 1').get()
    closeSync(openSync(destination,'wx',0o600))
    await backup(source,destination)
    const copy = new DatabaseSync(destination,{readOnly:true})
    try {
      const checks = copy.prepare('PRAGMA integrity_check').all()
      if (checks.length !== 1 || checks[0].integrity_check !== 'ok') throw Error('Integrity check failed.')
    } finally { copy.close() }
    console.log('Verified loan backup at '+destination)
  } finally { source.close() }
}
snapshot(process.argv[2]).catch(error=>{ console.error('Backup failed:',error.message); process.exitCode=1 })
