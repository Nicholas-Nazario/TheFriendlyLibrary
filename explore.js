const {randomInt} = require('node:crypto')

function shuffled(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

const genres = [
  ['Science fiction', /science fiction|space opera|cyberpunk/],
  ['Fantasy', /fantasy/],
  ['Mystery & crime', /mystery|crime|detective/],
  ['History', /history|historical/],
  ['Horror', /horror/],
  ['Thrillers', /thriller|suspense/],
  ['Romance', /romance/],
  ['Politics', /politics|political/],
  ['Business', /business/]
]
const styles = [
  ['5 stars', book => book.topRating === 5],
  ['4+ stars', book => book.topRating >= 4],
  ['Memoirs', /memoir/],
  ['Biographies', /biograph/],
  ['Classics', /classic/],
  ['Short stories', /short stories/],
  ['Graphic novels & comics', /graphic novels|comics|manga/],
  ['Literary fiction', /literary fiction/],
  ['Short reads', book => book.pages && book.pages <= 250],
  ['Long reads', book => book.pages >= 500],
  ['On multiple shelves', book => book.owners.length > 1]
]

function explore(matches,available,authors,score) {
  const shelves = matches ? [{title:'Want to Read',items:matches}] : []
  const used = new Set(matches?.map(book=>book.id))
  const picks = shuffled(available)
  function add(title,items) {
    if (!items.length) return
    shelves.push({title,items})
    for (const book of items) used.add(book.id)
  }
  const personal = matches ? [
    ['Authors on your reading list', picks.filter(book=>book.authors.some(name=>authors.has(name)))],
    ['Genres on your reading list', picks.filter(book=>score(book)>0).sort((a,b)=>score(b)-score(a))]
  ] : []
  for (const [title,items] of personal) {
    if (randomInt(4) !== 0) add(title,items.filter(book=>!used.has(book.id)).slice(0,12))
  }
  function collection([title,rule]) {
    const match = typeof rule==='function' ? rule : book=>book.genres.some(g=>rule.test(g))
    return [title,picks.filter(match)]
  }
  const collections = [genres.map(collection),styles.map(collection)]
  const groups = shuffled(collections.map(shuffled))
  while (shelves.length < 5 && groups.some(group=>group.length)) {
    for (const group of groups) {
      if (shelves.length === 5) break
      while (group.length) {
        const [title,books] = group.pop()
        const items = books.filter(book=>!used.has(book.id)).slice(0,12)
        if (items.length < 2) continue
        add(title,items)
        break
      }
    }
  }
  // Allow overlap in the expanded list so even small collections can appear.
  const shown = new Set(shelves.map(shelf=>shelf.title))
  const more = [...personal,...collections.flat()]
    .filter(([title,items])=>items.length && !shown.has(title))
    .map(([title,items])=>({title,items:items.slice(0,12)}))
  return {shelves,more}
}
module.exports = explore

module.exports.availability = function availability(book,me,loans) {
  if (book.owners.includes(me)) return 'You own this'
  const active = loans.filter(loan=>loan.active && loan.book===book.id && book.owners.includes(loan.owner))
  if (active.length < book.owners.length) return 'Available to borrow'
  return active.some(loan=>loan.status==='Requested') ? 'Requested' : 'On loan'
}
