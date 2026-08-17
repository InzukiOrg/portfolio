import { ref, onMounted, onUnmounted } from 'vue'

export function useDraggable(elRef, handleRef, options = {}) {
  const wasDragged = ref(false)
  let dragged = false
  const saveState = options.onSave ?? (() => {})

  function onMouseDown(e) {
    if (e.target.closest('.tb, button, a, input, .resize-handle')) return

    const el = elRef.value
    if (!el) return

    if (options.disabled?.value) {
      if (!options.onBeforeDrag?.(e)) return
    }

    e.preventDefault()
    dragged = false
    wasDragged.value = false

    const rect = el.getBoundingClientRect()
    const origLeft = rect.left
    const origTop = rect.top
    const origWidth = rect.width
    const origHeight = rect.height
    const startX = e.clientX
    const startY = e.clientY
    const grabOffsetX = startX - origLeft
    const grabOffsetY = startY - origTop
    let lastLeft = origLeft
    let lastTop = origTop
    let ghost = null
    let dropPreview = null

    function clampToViewport(left, top) {
      const taskbarH = 36

      if (options.windowDrag) {
        const minPeek = options.minPeek ?? 40
        const maxOffscreenBottom = options.maxOffscreenBottom ?? 320

        if (left + origWidth < minPeek) left = minPeek - origWidth
        if (left > window.innerWidth - minPeek) left = window.innerWidth - minPeek

        if (top < 0) top = 0

        const maxTop = Math.min(
          window.innerHeight - minPeek,
          window.innerHeight + maxOffscreenBottom - origHeight,
        )

        if (top > maxTop) top = maxTop

        return { left, top }
      }

      if (left < 0) left = 0
      if (left + origWidth > window.innerWidth) left = window.innerWidth - origWidth

      if (top < 0) top = 0
      if (top + origHeight > window.innerHeight - taskbarH) {
        top = window.innerHeight - taskbarH - origHeight
      }

      return { left, top }
    }

    function computeSnapped(left, top) {
      let newLeft = left
      let newTop = top

      if (options.grid) {
        newLeft = Math.round(newLeft / options.grid) * options.grid
        newTop = Math.round(newTop / options.grid) * options.grid
      }

      return clampToViewport(newLeft, newTop)
    }

    function isTargetValid(left, top) {
      return !options.isOccupied?.(left, top, el)
    }

    function resolveTarget(left, top) {
      const snapped = computeSnapped(left, top)
      const valid = isTargetValid(snapped.left, snapped.top)

      if (!valid) {
        return { left: lastLeft, top: lastTop, valid: false, preview: snapped }
      }

      return { left: snapped.left, top: snapped.top, valid: true, preview: snapped }
    }

    function createGhost() {
      ghost = el.cloneNode(true)
      ghost.classList.add('desktop-shortcut-ghost')
      ghost.style.position = 'fixed'
      ghost.style.width = `${origWidth}px`
      ghost.style.height = `${origHeight}px`
      ghost.style.left = `${origLeft}px`
      ghost.style.top = `${origTop}px`
      ghost.style.transform = 'none'
      ghost.style.pointerEvents = 'none'
      document.body.appendChild(ghost)
      el.classList.add('dragging-source')
    }

    function removeGhost() {
      ghost?.remove()
      ghost = null
      dropPreview?.remove()
      dropPreview = null
      el.classList.remove('dragging-source')
    }

    function updateDropPreview(left, top, valid) {
      if (!dropPreview) {
        dropPreview = el.cloneNode(true)
        dropPreview.classList.add('desktop-shortcut-drop-preview')
        dropPreview.style.pointerEvents = 'none'
        document.body.appendChild(dropPreview)
      }

      dropPreview.style.position = 'fixed'
      dropPreview.style.width = `${origWidth}px`
      dropPreview.style.height = `${origHeight}px`
      dropPreview.style.left = `${left}px`
      dropPreview.style.top = `${top}px`
      dropPreview.style.transform = 'none'
      dropPreview.classList.toggle('is-invalid', !valid)
    }

    function moveGhost(clientX, clientY) {
      if (!ghost) return
      ghost.style.left = `${clientX - grabOffsetX}px`
      ghost.style.top = `${clientY - grabOffsetY}px`
    }

    if (!options.ghost) {
      el.style.position = 'fixed'
      el.style.left = `${origLeft}px`
      el.style.top = `${origTop}px`
      el.style.width = `${origWidth}px`
      el.style.height = `${origHeight}px`
      el.style.transform = 'none'
      el.classList.add('dragging')
    }

    function onMove(ev) {
      const dx = ev.clientX - startX
      const dy = ev.clientY - startY
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        dragged = true
        wasDragged.value = true
      }

      if (!dragged) return

      if (options.ghost) {
        if (!ghost) createGhost()
        moveGhost(ev.clientX, ev.clientY)

        const target = resolveTarget(
          ev.clientX - grabOffsetX,
          ev.clientY - grabOffsetY,
        )

        if (target.valid) {
          lastLeft = target.left
          lastTop = target.top
          updateDropPreview(target.left, target.top, true)
        } else {
          updateDropPreview(lastLeft, lastTop, false)
        }
        return
      }

      let newLeft = origLeft + dx
      let newTop = origTop + dy

      if (options.grid) {
        newLeft = Math.round(newLeft / options.grid) * options.grid
        newTop = Math.round(newTop / options.grid) * options.grid
      }

      if (options.isOccupied?.(newLeft, newTop, el)) {
        newLeft = lastLeft
        newTop = lastTop
      } else {
        lastLeft = newLeft
        lastTop = newTop
      }

      const clamped = clampToViewport(newLeft, newTop)
      el.style.left = `${clamped.left}px`
      el.style.top = `${clamped.top}px`
    }

    function onUp() {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)

      if (options.ghost) {
        removeGhost()

        if (dragged) {
          const target = resolveTarget(lastLeft, lastTop)
          if (target.valid && !options.isOccupied?.(target.left, target.top, el)) {
            el.style.left = `${target.left}px`
            el.style.top = `${target.top}px`
            if (options.saveKey) {
              saveState({
                [`${options.saveKey}Left`]: target.left,
                [`${options.saveKey}Top`]: target.top,
              })
            }
          }
        }

        if (options.onDragEnd) options.onDragEnd()
        return
      }

      el.classList.remove('dragging')

      if (dragged && options.saveKey) {
        const left = parseInt(el.style.left, 10)
        const top = parseInt(el.style.top, 10)

        if (options.isOccupied?.(left, top, el)) {
          el.style.left = `${origLeft}px`
          el.style.top = `${origTop}px`
        } else {
          saveState({
            [`${options.saveKey}Left`]: left,
            [`${options.saveKey}Top`]: top,
          })
        }

        if (options.onDragEnd) options.onDragEnd()
      }
    }

    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  onMounted(() => {
    handleRef.value?.addEventListener('mousedown', onMouseDown)
  })

  onUnmounted(() => {
    handleRef.value?.removeEventListener('mousedown', onMouseDown)
  })

  return { wasDragged }
}
