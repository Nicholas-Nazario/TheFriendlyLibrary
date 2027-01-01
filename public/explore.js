for (const shelf of document.querySelectorAll('.shelf')) {
  let start
  let dragged = false
  shelf.addEventListener('dragstart',event=>event.preventDefault())
  shelf.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='mouse' || event.button!==0) return
    dragged = false
    start = {x:event.clientX,scroll:shelf.scrollLeft,id:event.pointerId}
  })
  shelf.addEventListener('pointermove',event=>{
    if(!start || event.pointerId!==start.id || !(event.buttons&1)) return
    const distance = event.clientX-start.x
    if(!dragged && Math.abs(distance)<6) return
    if(!dragged){
      dragged = true
      shelf.setPointerCapture(event.pointerId)
      shelf.classList.add('dragging')
    }
    shelf.scrollLeft = start.scroll-distance
  })
  function stopDrag(){
    start = null
    shelf.classList.remove('dragging')
  }
  shelf.addEventListener('pointerup',stopDrag)
  shelf.addEventListener('pointercancel',stopDrag)
  shelf.addEventListener('lostpointercapture',stopDrag)
  shelf.addEventListener('click',event=>{
    if(dragged && event.detail){
      event.preventDefault()
      dragged = false
    }
  },true)
  const controls = shelf.parentElement.previousElementSibling.querySelector('.controls')
  if (!controls) continue
  const [previous,next] = controls.querySelectorAll('button')
  function update() {
    controls.hidden = shelf.scrollWidth <= shelf.clientWidth
    previous.disabled = shelf.scrollLeft <= 1
    next.disabled = shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 1
  }
  function move(direction) {
    shelf.scrollBy({left:direction*shelf.clientWidth,
      behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  previous.onclick = ()=>move(-1)
  next.onclick = ()=>move(1)
  shelf.addEventListener('scroll',update)
  new ResizeObserver(update).observe(shelf)
  update()
}

for (const popover of document.querySelectorAll('.about-shelf')) {
  const button = popover.previousElementSibling
  function position() {
    if (!popover.matches(':popover-open')) return
    const anchor = button.getBoundingClientRect()
    const left = anchor.left + anchor.width/2 - popover.offsetWidth/2
    popover.style.left = Math.max(8,Math.min(left,innerWidth-popover.offsetWidth-8))+'px'
    popover.style.top = (anchor.bottom+popover.offsetHeight+8 < innerHeight
      ? anchor.bottom+8 : Math.max(8,anchor.top-popover.offsetHeight-8))+'px'
  }
  popover.addEventListener('toggle',position)
  window.addEventListener('resize',position)
  window.addEventListener('scroll',position)
}
