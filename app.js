const express = require('express')
const session = require('express-session')
const crypto = require('node:crypto')
const {members,graphql} = require('./catalog')
const {APP_ORIGIN, libraryName, port, dbPath} = require('./config')
const {HARDCOVER_CLIENT_ID:client_id,HARDCOVER_CLIENT_SECRET:client_secret,SESSION_SECRET} = process.env
const redirect_uri = APP_ORIGIN+'/auth/hardcover/callback'
const random = ()=>crypto.randomBytes(32).toString('base64url')
const app = express()
app.locals.libraryName = libraryName
const SessionStore = require('./sessions')
const store = new SessionStore(dbPath + '.sessions.sqlite', SESSION_SECRET)
let library
async function refresh(){
  try { library = await members() }
  catch(error){ console.error('Member lookup failed:',error.message) }
}
app.set('view engine','ejs')
app.set('trust proxy',1)
app.use(express.static('public'))
app.get('/health',(_,res)=>res.send('OK'))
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
  if(!member && req.method==='POST') return res.sendStatus(403)
  if(!member) return res.render('login',{ready:!!library})
  res.locals.me=req.session.user
  next()
})
app.get('/',(req,res)=>res.render('home',{names:library.names}))
app.use((error,req,res,next)=>res.status(502).send('Could not complete the request. Please try again.'))
refresh()
app.listen(port,APP_ORIGIN.startsWith('https:')?'0.0.0.0':'localhost')
