const test = require('node:test')
const assert = require('node:assert/strict')
const {ledger} = require('./loans')

test('a successful request creates one private notification for 90 days', t => {
  t.mock.timers.enable({apis:['Date'],now:1000})
  const loans = ledger(':memory:')
  t.after(loans.close)
  const book = {id:1,title:'Dune',authors:['Frank Herbert'],owners:[2]}
  assert.equal(loans.request(book,2,3,'reader'),true)
  assert.equal(loans.request(book,2,3,'reader'),false)
  assert.deepEqual(loans.inbox(3),[])
  const items = loans.inbox(2)
  assert.equal(items.length,1)
  const [item] = items
  assert.match(item.message,/@reader.*Dune by Frank Herbert/)
  assert.equal(item.unread,1)
  assert.equal(loans.setUnread(3,item.id,false),0)
  loans.setUnread(2,item.id,false)
  assert.equal(loans.inbox(2)[0].unread,0)
  loans.setUnread(2,item.id,true)
  assert.equal(loans.inbox(2)[0].unread,1)
  t.mock.timers.tick(90*86400000)
  assert.deepEqual(loans.inbox(2),[])
  assert.equal(loans.purgeMail().changes,1)
})

test('only participants can update a reservation and each copy is independent', t => {
  const loans = ledger(':memory:')
  t.after(loans.close)
  const book = {id:1,title:'Dune',owners:[2,3]}
  assert.equal(loans.request(book,2,2),false)
  assert.equal(loans.request(book,2,1),true)
  assert.equal(loans.request(book,3,1),true)
  const id = loans.all().find(loan=>loan.owner===2).id
  assert.equal(loans.update(id,3,'Requested','Received'),false)
  assert.equal(loans.update(id,2,'Requested','Received'),true)
  assert.equal(loans.update(id,1,'Requested','Cancelled'),false)
  assert.equal(loans.update(id,1,'Received','Returned'),true)
  assert.equal(loans.request(book,2,3),true)
})

test('custom inbox retention leaves the loan history intact', t => {
  t.mock.timers.enable({apis:['Date'],now:1000})
  const loans = ledger(':memory:',1)
  t.after(loans.close)
  loans.request({id:1,title:'Dune',owners:[2]},2,1,'reader')
  t.mock.timers.tick(86400000)
  assert.deepEqual(loans.inbox(2),[])
  assert.equal(loans.all().length,1)
})
