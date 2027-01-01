const form = document.querySelector('.search')
const count = document.querySelector('#count')
const cards = Array.from(document.querySelectorAll('[data-book]'), element => {
  const book = JSON.parse(element.dataset.book)
  const text = [book.title,...book.authors].join(' ').toLowerCase()
  return {element,book,text}
})

const collator = new Intl.Collator('en',{sensitivity:'base',numeric:true})
function surname(name) {
  return name.split(',')[0].trim().replace(/\s+(?:jr|sr|ii|iii|iv)\.?$/i,'').split(/\s+/).pop()
}

let currentOrder
function sortBooks() {
  const order = form.elements.order.value
  if (currentOrder===order) return
  currentOrder = order
  const direction = ['reverse','titleReverse','long'].includes(order) ? -1 : 1
  const container = document.querySelector('section')
  cards.sort(({book:a},{book:b})=>{
    const title = collator.compare(a.title,b.title)
    if (order==='short'||order==='long') {
      return Number(!a.pages)-Number(!b.pages) || direction*(a.pages-b.pages) || title
    }
    if (order==='title'||order==='titleReverse') return direction*title
    const first = a.authors[0] || ''
    const second = b.authors[0] || ''
    return Number(!first)-Number(!second) ||
      direction*(collator.compare(surname(first),surname(second)) || collator.compare(first,second)) || title
  })
  for (const card of cards) container.append(card.element)
}

const panel = document.querySelector('#filters')
const toggle = form.querySelector('.toggle')
toggle.onclick = ()=>{
  panel.hidden = !panel.hidden
  toggle.setAttribute('aria-expanded',String(!panel.hidden))
}
form.addEventListener('keydown',event=>{
  if(event.key==='Escape' && !panel.hidden){
    panel.hidden=true
    toggle.setAttribute('aria-expanded','false')
    toggle.focus()
  }
})
for(const picker of panel.querySelectorAll('.picker')){
  const search=picker.querySelector('input')
  const options=picker.querySelectorAll('label')
  search.oninput=()=>{
    const text=search.value.toLowerCase().trim()
    let found=false
    for(const option of options){
      option.hidden=!option.textContent.toLowerCase().includes(text)
      if(!option.hidden) found=true
    }
    picker.querySelector('p').hidden=found
  }
}
document.querySelector('#clear').onclick=()=>{
  for(const checkbox of panel.querySelectorAll('input:checked')) checkbox.checked=false
  for(const input of panel.querySelectorAll('input[type=search]')){
    input.value=''
    input.oninput()
  }
  for(const slider of panel.querySelectorAll('input[type=range]')) slider.value=slider.defaultValue
  form.elements.owner.value=''
  filterBooks()
}

function filterBooks(event) {
  sortBooks()
  const {q,owner,min,max} = form.elements
  if (Number(min.value)>Number(max.value)) {
    if (event?.target===min) min.value=max.value
    else max.value=min.value
  }
  const limited = min.value!=='0' || max.value!==max.max
  document.querySelector('#range').textContent = limited ? min.value+'–'+max.value+' pages' : 'All page counts'
  const track = min.parentElement
  track.style.setProperty('--start',100*min.value/min.max+'%')
  track.style.setProperty('--end',100*max.value/max.max+'%')
  const terms = q.value.toLowerCase().trim().split(/\s+/)
  const selected = new FormData(form)
  const types=selected.getAll('type')
  const genres=selected.getAll('genres')
  const authors=selected.getAll('authors')
  const total=types.length+genres.length+authors.length+Number(limited)+Number(!!owner.value)
  document.querySelector('#total').textContent=total ? ' ('+total+')' : ''
  const chips=document.querySelector('#active-filters')
  chips.replaceChildren()
  function chip(label,remove){
    const button=document.createElement('button')
    button.textContent=label+' ×'
    button.setAttribute('aria-label','Remove '+label)
    button.onclick=()=>{remove();filterBooks()}
    chips.append(button)
  }
  for(const input of panel.querySelectorAll('input:checked')){
    chip(input.value,()=>{input.checked=false})
  }
  if(owner.value) chip(owner.selectedOptions[0].textContent,()=>{owner.value=''})
  if(limited) chip(document.querySelector('#range').textContent,()=>{
    min.value=min.defaultValue
    max.value=max.defaultValue
  })
  let matches = 0
  for (const {element,book,text} of cards) {
    const visible = terms.every(term=>text.includes(term))
      && (!owner.value || book.owners.includes(Number(owner.value)))
      && (!types.length || types.includes(book.type))
      && (!genres.length || book.genres.some(g=>genres.includes(g)))
      && (!authors.length || book.authors.some(a=>authors.includes(a)))
      && (!limited || book.pages && book.pages>=Number(min.value) && book.pages<=Number(max.value))
    element.hidden = !visible
    if (visible) matches++
  }
  count.textContent = matches===0 ? 'No matching books' : matches===1 ? '1 book' : matches+' books'
}

form.addEventListener('input',event=>{if(!event.target.closest('.picker input[type=search]')) filterBooks(event)})
form.addEventListener('submit',event=>event.preventDefault())
form.elements.owner.value = new URLSearchParams(location.search).get("owner") || ""
filterBooks()
