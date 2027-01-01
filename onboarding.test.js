const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {spawnSync,spawn} = require('node:child_process')
const {once} = require('node:events')
const {parseEnv} = require('node:util')

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'friendly-'))
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}))
  for (const file of ['.env.example','members.example.yaml']) fs.copyFileSync(file,path.join(cwd,file))
  const write = (name,value)=>fs.writeFileSync(path.join(cwd,name),value)
  const read = name=>fs.readFileSync(path.join(cwd,name),'utf8')
  const env = {
    PATH:process.env.PATH, MEMBERS_PATH:path.join(cwd,'private.yaml'),
    HARDCOVER_API_TOKEN:'test', HARDCOVER_CLIENT_ID:'test', HARDCOVER_CLIENT_SECRET:'test',
    SESSION_SECRET:'test', APP_ORIGIN:'http://localhost:3000'
  }
  write('private.yaml','members:\n  - username: reader\n')
  write('mock.cjs',`
    const users = [{id:1,username:'reader',lists:[{books_count:0,list_books:[]}]}]
    global.fetch = async () => ({ok:true,json:async()=>({data:{users,user_books:[]}})})
    const server = require('node:http').Server.prototype
    const listen = server.listen
    server.listen = function() {
      return listen.call(this,0,'127.0.0.1',()=>process.send(this.address().port))
    }
  `)
  const run = file=>spawnSync(process.execPath,['-r','./mock.cjs',path.join(__dirname,file)],{cwd,env,encoding:'utf8'})
  return {cwd,read,write,env,run}
}

test('clean setup generates a stable secret and keeps local edits',t=>{
  const {run,read,write} = fixture(t)
  assert.equal(run('setup.js').status,0)
  const env = read('.env')
  assert.match(parseEnv(env).SESSION_SECRET,/^[a-f0-9]{64}$/)
  assert.ok(read('members.yaml').includes('reader_one'))
  write('members.yaml','custom')
  assert.equal(run('setup.js').status,0)
  assert.equal(read('.env'),env)
  assert.equal(read('members.yaml'),'custom')
  assert.equal(run('wizard.js').status,1)
})

test('check reports visible members and explains missing accounts',t=>{
  const {run,write} = fixture(t)
  const result = run('check.js')
  assert.equal(result.status,0,result.stderr)
  assert.match(result.stdout,/@reader — 0 books/)
  write('private.yaml','members:\n  - username: reader\n  - username: missing\n')
  const failure = run('check.js')
  assert.equal(failure.status,1)
  assert.match(failure.stderr,/missing: check/)
})

for (const ready of [true,false]) {
  test('server starts with catalog ready = '+ready,{timeout:10000},async t=>{
    const {cwd,env,write} = fixture(t)
    if (!ready) write('private.yaml','members:\n  - username: missing\n')
    fs.cpSync(path.join(__dirname,'views'),path.join(cwd,'views'),{recursive:true})
    const child = spawn(process.execPath,['-r','./mock.cjs',path.join(__dirname,'app.js')],
      {cwd,env,stdio:['ignore','ignore','pipe','ipc']})
    t.after(()=>child.kill())
    const [port] = await Promise.race([once(child,'message'),once(child,'exit').then(()=>{throw Error('Startup failed')})])
    const get = route=>fetch('http://127.0.0.1:'+port+route)
    assert.equal((await get('/health')).status,200)
    assert.equal((await get('/ready')).status,ready?200:503)
    assert.match(await (await get('/')).text(),ready?/Sign in with Hardcover/:/catalog is unavailable/)
    assert.ok(fs.existsSync(path.join(cwd,'library.sqlite')))
  })
}

test('backup copies loan data and refuses to overwrite an existing snapshot',t=>{
  const {DatabaseSync} = require('node:sqlite')
  const {cwd,env} = fixture(t)
  const loans = require('./loans').ledger(path.join(cwd,'library.sqlite'))
  t.after(loans.close)
  loans.request({id:1,title:'Test',owners:[2]},2,1,'reader')
  const save = ()=>spawnSync(process.execPath,[path.join(__dirname,'backup.js'),'copy.sqlite'],{cwd,env,encoding:'utf8'})
  const first = save()
  assert.equal(first.status,0,first.stderr)
  assert.equal(save().status,1)
  const copy = new DatabaseSync(path.join(cwd,'copy.sqlite'),{readOnly:true})
  assert.equal(copy.prepare('SELECT title FROM loans').get().title,'Test')
  copy.close()
})
