const {DatabaseSync} = require('node:sqlite')
const {Store} = require('express-session')
const crypto = require('node:crypto')

// Keep Hardcover tokens out of the loan ledger and its backups.
module.exports = class SessionStore extends Store {
  constructor(path, secret) {
    super()
    this.db = new DatabaseSync(path)
    this.key = crypto.hkdfSync('sha256', secret, '', 'friendly-library/session-storage/v1', 32)
    this.db.exec(`
      PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY, expires INTEGER NOT NULL, payload BLOB NOT NULL
      );
      CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);
    `)
    this.read = this.db.prepare('SELECT payload FROM sessions WHERE id=? AND expires>?')
    this.write = this.db.prepare('INSERT OR REPLACE INTO sessions VALUES(?,?,?)')
    this.remove = this.db.prepare('DELETE FROM sessions WHERE id=?')
    const prune = this.db.prepare('DELETE FROM sessions WHERE expires<=?')
    prune.run(Date.now())
    setInterval(()=>{
      try { prune.run(Date.now()) }
      catch(error) { console.error('Session cleanup failed:', error.message) }
    }, 3600000).unref()
  }

  get(id, done) {
    let data
    try {
      const row = this.read.get(id, Date.now())
      if(row){
        const bytes = row.payload
        const cipher = crypto.createDecipheriv('aes-256-gcm', this.key, bytes.subarray(0,12))
        cipher.setAAD(Buffer.from(id))
        cipher.setAuthTag(bytes.subarray(12,28))
        data = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]))
      }
    } catch(error) { return done(error) }
    done(null, data)
  }

  set(id, data, done) {
    try {
      const iv = crypto.randomBytes(12)
      const cipher = crypto.createCipheriv('aes-256-gcm', this.key, iv)
      cipher.setAAD(Buffer.from(id))
      const body = cipher.update(JSON.stringify(data))
      const tail = cipher.final()
      this.write.run(id, new Date(data.cookie.expires).getTime(),
        Buffer.concat([iv, cipher.getAuthTag(), body, tail]))
    } catch(error) { return done(error) }
    done(null)
  }

  destroy(id, done) {
    try { this.remove.run(id) }
    catch(error) { return done(error) }
    done(null)
  }
}
