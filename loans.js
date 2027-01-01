const {DatabaseSync} = require('node:sqlite')
const actions = {
  Requested:['Shipped','Received','Cancelled'],
  Shipped:['Received','Returning','Returned'],
  Received:['Returning','Returned'],
  Returning:['Returned']
}
function ledger(path, inboxDays = 90) {
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY, book INTEGER, title TEXT, owner INTEGER, borrower INTEGER,
      status TEXT, checkout INTEGER, active INTEGER DEFAULT 1
    );
    CREATE UNIQUE INDEX IF NOT EXISTS reserved ON loans(book,owner) WHERE active=1;
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY, loan INTEGER, actor INTEGER, status TEXT, time INTEGER
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT, recipient INTEGER NOT NULL,
      message TEXT NOT NULL, created INTEGER NOT NULL, unread INTEGER NOT NULL DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS inbox ON notifications(recipient,created);
  `)
  const record = db.prepare('INSERT INTO events(loan,actor,status,time) VALUES(?,?,?,?)')
  const cutoff = () => Date.now() - inboxDays*86400000
  return {
    purgeMail:()=>db.prepare('DELETE FROM notifications WHERE created<=?').run(cutoff()),
    inbox:member=>db.prepare(`
      SELECT id,message,created,unread FROM notifications
      WHERE recipient=? AND created>? ORDER BY created DESC,id DESC
    `).all(member,cutoff()),
    setUnread(member,id,unread) {
      return db.prepare(`
        UPDATE notifications SET unread=? WHERE recipient=? AND id=? AND created>?
      `).run(Number(unread),member,id,cutoff()).changes
    },
    all:()=>db.prepare('SELECT * FROM loans ORDER BY id DESC').all(),
    history:id=>db.prepare('SELECT * FROM events WHERE loan=? ORDER BY id DESC').all(id),
    request(book,owner,actor,borrower=actor) {
      if (!book?.owners.includes(owner) || owner===actor) return false
      const result = db.prepare(`
        INSERT INTO loans(book,title,owner,borrower,status) VALUES(?,?,?,?,'Requested')
        ON CONFLICT DO NOTHING RETURNING id
      `)
      db.exec('BEGIN IMMEDIATE')
      try {
        const row = result.get(book.id,book.title,owner,actor)
        if (row) {
          const now = Date.now()
          record.run(row.id,actor,'Requested',now)
          const byline = book.authors?.length ? ' by '+book.authors.join(', ') : ''
          const message = `@${borrower} has requested your copy of ${book.title}${byline}.`
          db.prepare('INSERT INTO notifications(recipient,message,created) VALUES(?,?,?)')
            .run(owner,message,now)
        }
        db.exec('COMMIT')
        return !!row
      } catch(error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
    update(id,actor,previous,status) {
      if (!actions[previous]?.includes(status)) return false
      const now = Date.now()
      const checkout = ['Shipped','Received'].includes(status) ? now : null
      db.exec('BEGIN IMMEDIATE')
      try {
        const result = db.prepare(`
          UPDATE loans SET status=?, checkout=coalesce(checkout,?), active=?
          WHERE id=? AND active=1 AND status=? AND (owner=? OR borrower=?)
        `).run(status,checkout,Number(!!actions[status]),id,previous,actor,actor)
        if (result.changes) record.run(id,actor,status,now)
        db.exec('COMMIT')
        return !!result.changes
      } catch(error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
    close:()=>db.close()
  }
}
module.exports={ledger,actions}
