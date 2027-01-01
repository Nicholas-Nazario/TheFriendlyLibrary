const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const YAML = require('yaml')

function loadRoster() {
  let config
  try {
    config = YAML.parse(readFileSync(process.env.MEMBERS_PATH || join(__dirname, 'members.yaml'), 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') throw Error('Roster missing. Run npm run setup locally or check the mounted members.yaml and MEMBERS_PATH on your host.')
    throw error
  }
  if (!Array.isArray(config?.members) || !config.members.length) throw Error('members.yaml must contain a non-empty members list')
  const roster = config.members.map(member => member?.username)
  if (roster.some(name => typeof name !== 'string' || !name.trim() || name !== name.trim() || name.startsWith('@')))
    throw Error('Each member must have a Hardcover username without @ or surrounding whitespace')
  if (new Set(roster.map(name => name.toLowerCase())).size !== roster.length) throw Error('Duplicate member username in members.yaml')
  return roster
}
const roster = loadRoster()
async function graphql(query, token) {
  const response = await fetch('https://api.hardcover.app/v1/graphql', {
    method:'POST', headers:{authorization:'Bearer '+token.replace(/^Bearer /i,''),
      'content-type':'application/json','user-agent':'FriendlyLibrary/1.0'},
    body:JSON.stringify({query}), signal:AbortSignal.timeout(15000)
  })
  if (!response.ok) throw Error('Hardcover HTTP '+response.status)
  const result = await response.json()
  if (result.errors) throw Error(result.errors[0].message)
  return result.data
}
const groups = [
  ['science fiction', /science[- ]fiction|sci[- ]?fi|space opera|cyberpunk/],
  ['fantasy', /fantasy|sword and sorcery/],
  ['dystopia', /dystopi|post[- ]apocalyptic/],
  ['adventure', /adventure/],
  ['mystery', /mystery|detective/],
  ['crime', /crime/],
  ['thriller', /thriller|suspense/],
  ['horror', /horror/],
  ['romance', /romance/],
  ['literary fiction', /literary fiction|fiction\/literary/],
  ['historical fiction', /historical fiction/],
  ['classics', /\bclassics?\b/],
  ['history', /\bhistory\b|world war/],
  ['memoir', /memoir/],
  ['biography', /biograph/],
  ['politics', /politic/],
  ['philosophy', /philosoph/],
  ['psychology', /psychology/],
  ['business', /business|leadership/],
  ['economics', /economics/],
  ['self-help', /self[- ]help|personal (growth|development)/],
  ['science', /^(science|physics|chemistry|science & technology|science & engineering)$/],
  ['religion', /religion|spirituality/],
  ['mythology', /mythology/],
  ['humor', /humou?r|comedy/],
  ['poetry', /poetry/],
  ['short stories', /short stories/],
  ['graphic novels', /graphic novels|comics|manga/],
  ['young adult', /young adult/],
  ['travel', /travel/],
  ['health', /health|fitness/]
]
function classify(tags) {
  const votes=new Map()
  for(const {tag,count} of tags){
    const label=tag.toLowerCase().trim()
    for(const [group,pattern] of groups){
      if(pattern.test(label)) votes.set(group,(votes.get(group)||0)+count)
    }
  }
  const genres=[...votes.keys()].sort((a,b)=>votes.get(b)-votes.get(a))
  const raw=tags.map(t=>t.tag).join(' ').toLowerCase().replace(/non[- ]?fiction/g,'nonfiction')
  const nonfiction=/nonfiction|biograph|memoir|self[- ]help|business|history|philosophy|psychology|economics|politics|true crime/.test(raw)
  const fiction=/\bfiction\b|fantasy|novels?|thriller|mystery|romance|horror|dystop|space opera|cyberpunk/.test(raw.replace(/true crime/g,''))
  const type=fiction===nonfiction ? 'Unclassified' : fiction ? 'Fiction' : 'Nonfiction'
  return {genres,type}
}
function leadAuthor(book){
  const authors=book.contributions.filter(c=>c.contributor_role_id===1 && c.author?.name)
  return (authors.find(c=>c.primary_override)||authors[0])?.author.name
}
function metadata(book){
  const tags=book.cached_tags||{}
  const author=leadAuthor(book)
  return {...classify(tags.Genre||[]),authors:author?[author]:[]}
}
const bookFields = 'book{id title pages cached_tags image{url} contributions{contributor_role_id primary_override author{name}}}'
const pageFields = offset => `id books_count list_books(order_by:{id:asc},limit:500,offset:${offset}){${bookFields}}`

async function ownedBooks(user) {
  const list = user.lists[0]
  const incomplete = () => Error('Incomplete Owned list for '+user.username)
  if (!list || !Number.isSafeInteger(list.books_count)) throw incomplete()
  const rows = [...list.list_books]
  while (rows.length < list.books_count) {
    const {lists} = await graphql(`{lists(where:{id:{_eq:${list.id}}}){${pageFields(rows.length)}}}`,
      process.env.HARDCOVER_API_TOKEN)
    const page = lists[0]
    if (page?.books_count !== list.books_count || !page.list_books.length) throw incomplete()
    rows.push(...page.list_books)
  }
  if (rows.length !== list.books_count || rows.some(row=>!row.book) ||
      new Set(rows.map(row=>row.book.id)).size !== rows.length)
    throw incomplete()
  return rows
}

async function catalog(report) {
  const {users} = await graphql(`{users(where:{username:{_in:${JSON.stringify(roster)}}}){
    id username image{url} lists(where:{name:{_eq:"Owned"}}){
      ${pageFields(0)}
    }
  }}`,process.env.HARDCOVER_API_TOKEN)
  const books = new Map()
  const failures = []
  for (const name of roster) {
    const user = users.find(u => u.username === name)
    if (!user) {
      failures.push(name + ': check the exact Hardcover username and profile visibility.')
      continue
    }
    let rows
    try {
      rows = await ownedBooks(user)
    } catch (error) {
      failures.push(name + ': ' + error.message + '. Check the Owned list name and visibility to the token holder.')
      continue
    }
    report?.(name, rows.length)
    for (const {book} of rows) {
      if (!books.has(book.id)) books.set(book.id,{
        id:book.id,title:book.title,cover:book.image?.url,
        pages:book.pages, ...metadata(book),
        editions:{},owners:[]
      })
      books.get(book.id).owners.push(user.id)
    }
  }
  if (failures.length) throw Error(failures.join('\n'))
  try {
    const {user_books} = await graphql(`{user_books(where:{
      book_id:{_in:[${[...books.keys()]}]},user_id:{_in:[${users.map(u=>u.id)}]}
    }){book_id user_id rating edition{image{url} isbn_13}}}`,process.env.HARDCOVER_API_TOKEN)
    for (const row of user_books) {
      const book=books.get(row.book_id)
      if (book && row.rating != null) book.topRating=Math.max(book.topRating ?? 0, row.rating)
      if (book?.owners.includes(row.user_id) && row.edition) {
        book.editions[row.user_id]={cover:row.edition.image?.url,isbn:row.edition.isbn_13}
      }
    }
  } catch {
    console.warn('Edition and rating lookup unavailable. Using default covers.')
  }
  return {books:[...books.values()].sort((a,b)=>a.title.localeCompare(b.title)),
    avatars:Object.fromEntries(users.map(u=>[u.id,u.image?.url])),
    names:Object.fromEntries(users.map(u=>[u.id,u.username])), refreshed:Date.now()}
}
function coverFor(book,me,loans) {
  const available=book.owners.filter(id=>!loans.some(l=>l.active && l.book===book.id && l.owner===id))
  const owners=book.owners.includes(me) ? [me] : available.length ? available : book.owners
  const selected=owners.map(id=>book.editions[id]?.cover).find(Boolean)
  return {...book,cover:selected||book.cover}
}
module.exports={catalog,graphql,coverFor,metadata}
