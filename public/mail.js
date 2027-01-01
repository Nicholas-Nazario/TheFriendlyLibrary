{
  const openMail = document.querySelector('#mail-open')
  const badge = openMail.querySelector('strong')
  const dialog = document.querySelector('#mail')
  const status = dialog.querySelector('[role=status]')
  const letters = dialog.querySelector('#letters')
  let messages = []
  let revision = 0

  function updateCount(){
    const count = messages.filter(item => item.unread).length
    badge.hidden = !count
    badge.textContent = count
    openMail.setAttribute('aria-label', 'Inbox, '+count+' unread')
    dialog.querySelector('h2').textContent = count ? 'New messages' : 'Inbox'
  }

  function letter(item){
    const card = document.createElement('div')
    card.className = 'letter'
    const time = document.createElement('time')
    const date = new Date(item.created)
    time.dateTime = date.toISOString()
    time.textContent = date.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
    const body = document.createElement('p')
    const request = /^(@.+?) has requested your copy of (.+?)\.$/s.exec(item.message)
    if(request){
      const [,requester,book] = request
      const name = document.createElement('strong')
      name.textContent = requester
      const title = document.createElement('strong')
      const byline = book.lastIndexOf(' by ')
      title.textContent = byline < 0 ? book : book.slice(0,byline)
      body.append(name,' requested your copy of ',title)
      if(byline >= 0) body.append(book.slice(byline+1))
    } else {
      body.textContent = item.message
    }
    const link = document.createElement('a')
    link.href = '/?view=loans&side=lent'
    link.textContent = 'View requests'
    const toggle = document.createElement('button')
    function paint(){
      card.classList.toggle('unread',!!item.unread)
      toggle.textContent = item.unread ? 'Mark read' : 'Mark unread'
    }
    paint()
    toggle.onclick = async () => {
      toggle.disabled = true
      const unread = item.unread ? 0 : 1
      try {
        const result = await fetch('/notifications/'+item.id,{
          method:'POST',body:new URLSearchParams({unread})
        })
        if(result.status!==204) throw Error()
        item.unread = unread
        paint()
        updateCount()
        status.textContent = ''
      } catch {
        status.textContent = 'Could not save. Reopen the log to refresh.'
      } finally {
        toggle.disabled = false
      }
    }
    card.append(time,body,link,toggle)
    return card
  }

  async function refreshMail(){
    const current = ++revision
    try {
      const result = await fetch('/notifications')
      if(!result.ok) throw Error()
      const data = await result.json()
      if(current!==revision) return
      messages = data
      updateCount()
      letters.replaceChildren(...messages.map(letter))
      status.textContent = messages.length ? '' : 'No notifications yet.'
    } catch {
      if(current===revision) status.textContent = 'Could not load notifications. Reopen to try again.'
    }
  }
  openMail.onclick = () => {
    dialog.showModal()
    refreshMail()
  }
  refreshMail()
  setInterval(() => {
    if(!document.hidden && !dialog.open) refreshMail()
  },60000)
}
