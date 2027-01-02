const formatReview=require('./review')
const express = require('express')
const explore = require('./explore')
const session = require('express-session')
const crypto = require('node:crypto')
const {catalog,graphql,coverFor,metadata} = require('./catalog')
const {ledger,actions} = require('./loans')
const {APP_ORIGIN, libraryName, timeZone, port, refreshMinutes, inboxDays, dbPath} = require('./config')
const {HARDCOVER_CLIENT_ID:client_id,HARDCOVER_CLIENT_SECRET:client_secret,SESSION_SECRET} = process.env
const dates = new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short',timeZone})
const date = time => dates.format(time)+' '+timeZone
const redirect_uri = APP_ORIGIN+'/auth/hardcover/callback'
const random = ()=>crypto.randomBytes(32).toString('base64url')
const app = express()
app.locals.libraryName = libraryName
app.locals.inboxDays = inboxDays
app.locals.date = date
const SessionStore = require('./sessions')
const loans = ledger(dbPath,inboxDays)
loans.purgeMail()
setInterval(loans.purgeMail,3600000).unref()
const store = new SessionStore(dbPath + '.sessions.sqlite', SESSION_SECRET)
let library
async function refresh(){
  try { library = await catalog() }
  catch(error){ console.error('Catalog refresh failed:',error.message) }
}
app.set('view engine','ejs')
app.set('trust proxy',1)
app.use(express.static('public'))
app.get('/health',(_,res)=>res.send('OK'))
app.get('/ready',(_,res)=>library ? res.send('Ready') : res.status(503).send('Waiting for catalog'))
app.use(express.urlencoded({extended:false,limit:'4kb'}))
app.use(session({store,secret:SESSION_SECRET,resave:false,saveUninitialized:false,
  cookie:{sameSite:'lax',secure:APP_ORIGIN.startsWith('https:'),maxAge:86400000}}))
app.use((req,res,next)=>{
  res.set('Cache-Control','no-store')
  if(req.method==='POST' && req.get('origin')!==APP_ORIGIN) return res.sendStatus(403)
  next()
})
app.get('/login',(req,res)=>{
  if(!req.session.user) req.session.cookie.maxAge=600000
  const state=random(), verifier=random()
  req.session.oauth={state,verifier,time:Date.now()}
  const params=new URLSearchParams({client_id,redirect_uri,state,response_type:'code',
    scope:'read:me read:library read:library:private',code_challenge_method:'S256',
    code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url')})
  res.redirect('https://hardcover.app/oauth2/authorize?'+params)
})
app.get('/auth/hardcover/callback',async(req,res)=>{
  const oauth=req.session.oauth
  delete req.session.oauth
  if(!oauth || oauth.state!==req.query.state || Date.now()-oauth.time>600000 ||
    req.query.iss!=='https://api.hardcover.app' || !req.query.code) return res.status(400).send('Sign-in expired or declined. Return to the library and try again.')
  const response=await fetch('https://api.hardcover.app/oauth2/token',{
    method:'POST',body:new URLSearchParams({client_id,client_secret,redirect_uri,
      grant_type:'authorization_code',code:req.query.code,code_verifier:oauth.verifier}),
    signal:AbortSignal.timeout(15000)
  })
  if(!response.ok) throw Error('Token exchange failed')
  const {access_token}=await response.json()
  const {me}=await graphql('{me{id}}',access_token)
  const id=me[0]?.id
  if(!library?.names[id]) return res.status(403).send('This library is private or temporarily unavailable.')
  req.session.regenerate(error=>{
    if(error) return res.sendStatus(500)
    req.session.cookie.maxAge=30*86400000
    req.session.user=id
    req.session.accessToken=access_token
    res.redirect('/')
  })
})
app.post('/logout',(req,res)=>req.session.destroy(()=>res.redirect('/')))
app.use((req,res,next)=>{
  const member=library?.names[req.session.user]
  if(!member && (req.method==='POST' || req.path==='/notifications')) return res.sendStatus(403)
  if(!member) return res.render('login',{ready:!!library})
  res.locals.me=req.session.user
  res.locals.avatars=library.avatars
  next()
})
app.get('/notifications',(req,res)=>{
  res.set('Cache-Control','no-store').json(loans.inbox(res.locals.me))
})
app.post('/notifications/:id',(req,res)=>{
  const id=Number(req.params.id)
  const unread=req.body?.unread
  if(!Number.isSafeInteger(id) || !['0','1'].includes(unread)) return res.sendStatus(400)
  res.sendStatus(loans.setUnread(res.locals.me,id,unread==='1') ? 204 : 404)
})
app.get('/members',(req,res)=>{
  const {names,books}=library
  const members=Object.entries(names).map(([id,name])=>({
    id,name,count:books.filter(book=>book.owners.includes(Number(id))).length
  })).sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name))
  res.render('members',{members,names})
})
app.get(['/reviews','/members/:id'],async(req,res)=>{
  const {names,books}=library
  const id=req.params.id===undefined ? null : Number(req.params.id)
  if(id!==null && !Object.hasOwn(names,id)) return res.sendStatus(404)
  const ids=id===null ? Object.keys(names).map(Number).filter(Number.isSafeInteger) : [id]
  const {user_books}=ids.length ? await graphql(`{user_books(
    where:{user_id:{_in:[${ids}]},status_id:{_eq:3},review:{_is_null:false}}
    order_by:{last_read_date:desc_nulls_last}){
    user_id book_id last_read_date rating review review_has_spoilers
    book{title slug image{url} contributions{contributor_role_id primary_override author{name}}}
  }}`,process.env.HARDCOVER_API_TOKEN) : {user_books:[]}
  const reviews=user_books.filter(row=>row.review?.trim() && row.book && Object.hasOwn(names,row.user_id))
  for(const {book} of reviews) book.authors=metadata(book).authors
  res.render('profile',{formatReview,id,names,reviews,catalogIds:new Set(books.map(book=>book.id))})
})
app.get('/',async(req,res)=>{
  const {me}=res.locals
  const {names,refreshed}=library
  const all=loans.all()
  const mine=req.query.view==='loans'
  const books=library.books.map(book=>coverFor(book,me,all))
  if(!mine && req.query.view!=='catalog'){
    const cards=books.map(book=>({...book,availability:explore.availability(book,me,all)}))
    let matches=[]
    let interests=[]
    let listError=false
    try {
      const query=`{me{id user_books(where:{status_id:{_eq:1}}){book_id book{cached_tags contributions{contributor_role_id primary_override author{name}}}}}}`
      const account=(await graphql(query,req.session.accessToken)).me[0]
      if(account?.id!==me) throw Error('Account mismatch')
      let rows=account.user_books
      if(!rows.length){
        const configured=(await graphql(query,process.env.HARDCOVER_API_TOKEN)).me[0]
        if(configured?.id===me) rows=configured.user_books
      }
      interests=rows.map(row=>row.book).filter(Boolean).map(metadata)
      const wanted=new Set(rows.map(row=>row.book_id))
      matches=cards.filter(book=>wanted.has(book.id))
    } catch {
      listError=true
    }
    const available=cards.filter(book=>book.availability==='Available to borrow')
    const authors=new Set(interests.flatMap(book=>book.authors))
    const genres=new Map()
    for(const book of interests){
      for(const genre of book.genres){
        if(genre!=='fiction' && genre!=='nonfiction') genres.set(genre,(genres.get(genre)||0)+1)
      }
    }
    const score=book=>
      book.genres.reduce((sum,genre)=>sum+Math.min(3,genres.get(genre)||0),0)
    const {shelves,more}=explore(matches,available,authors,score)
    return res.render('explore',{shelves,more,names,listError})
  }
  const lent=req.query.side==='lent'
  const entries=mine ? all.filter(l=>(lent ? l.owner : l.borrower)===me) : []
  res.render('library',{books,names,refreshed,all,mine,lent,entries,actions,loans,
    conflict:req.query.conflict})
})
app.get('/books/:id',async(req,res)=>{
  const book=library.books.find(b=>b.id===Number(req.params.id))
  if(!book) return res.sendStatus(404)
  const names=library.names
  const data=await graphql(`{
    books(where:{id:{_eq:${book.id}}}){
      description release_year slug cached_tags contributions{contribution author{name bio slug}}
      book_series{position series{name}}
    }
    user_books(where:{book_id:{_eq:${book.id}},user_id:{_in:[${Object.keys(names)}]},status_id:{_eq:3}}){
      user_id last_read_date rating review review_has_spoilers
    }
  }`,process.env.HARDCOVER_API_TOKEN)
  if(!data.books[0]) return res.sendStatus(404)
  const entries=loans.all().filter(l=>l.book===book.id)
  res.render('book',{formatReview,book,names,detail:data.books[0],readers:data.user_books,entries,loans,actions})
})
app.post('/request',(req,res)=>{
  const book=library.books.find(b=>b.id===Number(req.body.book))
  const owner=Number(req.body.owner)
  const ok=loans.request(book,owner,res.locals.me,library.names[res.locals.me])
  res.redirect(303,'/?view=loans'+(ok?'':'&conflict=1'))
})
app.post('/update',(req,res)=>{
  const ok=loans.update(Number(req.body.id),res.locals.me,req.body.previous,req.body.status)
  const side=loans.all().find(l=>l.id===Number(req.body.id))?.owner===res.locals.me ? '&side=lent' : ''
  res.redirect(303,'/?view=loans'+side+(ok?'':'&conflict=1'))
})
app.use((error,req,res,next)=>res.status(502).send('Could not complete the request. Please try again.'))
refresh()
setInterval(refresh,refreshMinutes*60000)
app.listen(port,APP_ORIGIN.startsWith('https:')?'0.0.0.0':'localhost')
