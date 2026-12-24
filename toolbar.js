// Logseq DB mobile web toolbar (prototype): outdent / indent above the keyboard.
// Loaded into the Logseq page itself by index.html, because a plugin's own
// isolated frame cannot see where the keyboard is.
(() => {
  const ID = 'ls-kb-toolbar'
  // Running the script twice replaces the old bar instead of stacking a second.
  window.__lsKbToolbar?.destroy()

  const HEIGHT = 44
  const BUTTONS = [
    { label: 'Outdent', icon: 'M20 12H4m6-6-6 6 6 6', command: 'logseq.editor/outdent' },
    { label: 'Indent', icon: 'M4 12h16m-6-6 6 6-6 6', command: 'logseq.editor/indent' },
  ]

  const abort = new AbortController()
  const { signal } = abort
  const isTouch = () => navigator.maxTouchPoints > 0
  const isBlockEditor = (el) =>
    el instanceof HTMLTextAreaElement && el.id.startsWith('edit-block-')

  const style = document.createElement('style')
  style.textContent = `
    #${ID} {
      position: fixed; top: 0; left: 0; z-index: 9999;
      display: none; box-sizing: border-box; height: ${HEIGHT}px;
      padding: 0 8px; gap: 4px; align-items: center;
      background: var(--ls-secondary-background-color, #f7f7f7);
      color: var(--ls-primary-text-color, #333);
      border-top: 1px solid var(--ls-border-color, #ccc);
      touch-action: none; user-select: none; -webkit-user-select: none;
    }
    #${ID}.visible { display: flex; }
    #${ID} button {
      width: 48px; height: 40px; border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
    }
    #${ID} button.pressed { background: var(--ls-tertiary-background-color, #ddd); }
  `

  const bar = document.createElement('div')
  bar.id = ID
  bar.setAttribute('role', 'toolbar')
  bar.setAttribute('aria-label', 'Editing')

  // Moving a block makes Logseq replace its textarea, filled from a copy of the
  // text taken when the command started. Letters typed around then get lost:
  //  1. before the swap, they land in the old textarea, which is thrown away;
  //  2. for a while after it, iOS sends keydown but its keyboard is not connected
  //     to the new textarea, so nothing is inserted;
  //  3. once the move is stored, Logseq writes the old text back over new letters.
  // So remember what the text should be, and put it back when one of these hits.
  const WATCH_TIME = 1500 // after a tap or swap; the block may not be movable at all
  const INSERT_TIME = 100 // iOS usually inserts a letter within ~30 ms of its keydown
  let move = null // { editor, stale, value, caret, until }
  let unconfirmed = null // letters iOS has yet to insert; null once it is connected
  let inserted = [] // letters inserted for iOS since the last keydown
  let inserting = false // true during our own edits

  const run = (command) => {
    const editor = document.activeElement
    if (isBlockEditor(editor)) {
      const { value, selectionStart: caret } = editor
      const stale = move?.editor === editor ? move.stale : []
      move = { editor, stale: [...stale, value], value, caret }
      watch()
    }
    window.logseq.api.invoke_external_command(command)
  }

  // Edit through execCommand so that Logseq sees an ordinary input event.
  const replaceRange = (editor, start, end, text) => {
    editor.setSelectionRange(start, end)
    inserting = true
    if (text) document.execCommand('insertText', false, text)
    else if (end > start) document.execCommand('delete')
    inserting = false
  }

  // If the textarea fell back to an old text, redo only the part that differs.
  const restore = () => {
    const { editor, stale, value, caret } = move
    const now = editor.value
    if (now === value || document.activeElement !== editor) return
    if (!stale.some((text) => text.trim() === now.trim())) return
    let start = 0
    while (start < now.length && start < value.length && now[start] === value[start]) start++
    let tail = 0
    while (tail < now.length - start && tail < value.length - start &&
      now[now.length - 1 - tail] === value[value.length - 1 - tail]) tail++
    replaceRange(editor, start, now.length - tail, value.slice(start, value.length - tail))
    editor.setSelectionRange(caret, caret)
  }

  const remember = () => {
    if (!move) return
    move.value = move.editor.value
    move.caret = move.editor.selectionStart
  }

  const watch = () => {
    const current = move
    current.until = performance.now() + WATCH_TIME
    const check = () => {
      if (move !== current || signal.aborted) return
      if (performance.now() > current.until) {
        move = null
        return
      }
      restore()
      requestAnimationFrame(check)
    }
    requestAnimationFrame(check)
  }

  document.addEventListener('input', (e) => {
    if (e.target === move?.editor) remember()
  }, { signal, capture: true })

  document.addEventListener('focusin', ({ target }) => {
    if (!move || target === move.editor || !isBlockEditor(target)) return
    if (target.id !== move.editor.id) {
      move = unconfirmed = null // the user went to another block
      return
    }
    move = { ...move, editor: target }
    unconfirmed ??= []
    watch() // first check is a frame away, after Logseq has restored the cursor
  }, { signal })

  // Insert the first `count` letters that iOS did not.
  const insertLost = (count) => {
    const lost = unconfirmed.splice(0, count)
    inserted.push(...lost)
    const editor = document.activeElement
    if (!lost.length || !isBlockEditor(editor)) return
    if (move) restore()
    replaceRange(editor, editor.selectionStart, editor.selectionEnd,
      lost.map(({ key }) => key).join(''))
  }

  // Before Logseq acts on Backspace, Enter and the like, give it the full text.
  window.addEventListener('keydown', (e) => {
    inserted = [] // iOS finishes with one key before it sends the next
    if (move) restore()
    if (unconfirmed && [...e.key].length !== 1) insertLost(unconfirmed.length)
  }, { signal, capture: true })

  // After Logseq has acted, which can change the text without an input event.
  window.addEventListener('keydown', (e) => {
    if (!isBlockEditor(e.target)) return
    if (e.defaultPrevented || [...e.key].length !== 1) {
      setTimeout(remember)
      return
    }
    if (!unconfirmed || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return
    const letter = { key: e.key }
    unconfirmed.push(letter)
    setTimeout(() => {
      const index = unconfirmed ? unconfirmed.indexOf(letter) : -1
      if (index >= 0) insertLost(index + 1)
    }, INSERT_TIME)
  }, { signal })

  document.addEventListener('beforeinput', (e) => {
    const editor = e.target
    if (inserting || !isBlockEditor(editor)) return
    const before = editor.value
    const matches = ({ key }) => key === e.data
    const index = unconfirmed ? unconfirmed.findIndex(matches) : -1
    if (index >= 0) {
      insertLost(index) // iOS is connected again; any earlier letters were lost
      unconfirmed = null
    } else if (inserted.some(matches)) {
      e.preventDefault() // iOS was only late, and the letter is already there
      unconfirmed = null
      inserted = []
      return
    }
    inserted = []
    // Logseq may have just written the old text back. Repair that first, or the
    // new letter would make the shortened text look like what the user wants.
    if (move) restore()
    if (editor.value !== before && e.inputType === 'insertText' && e.data) {
      e.preventDefault() // iOS was aiming at the text as it was before the repair
      replaceRange(editor, editor.selectionStart, editor.selectionEnd, e.data)
    }
  }, { signal, capture: true })

  for (const { label, icon, command } of BUTTONS) {
    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute('aria-label', label)
    button.innerHTML =
      `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icon}"/></svg>`
    button.addEventListener('pointerdown', () => {
      button.classList.add('pressed')
      run(command)
    })
    for (const type of ['pointerup', 'pointercancel']) {
      button.addEventListener(type, () => button.classList.remove('pressed'))
    }
    bar.append(button)
  }

  // Keep focus in the block (so the keyboard stays open), and keep Logseq from
  // treating a toolbar tap as a click outside the editor.
  for (const type of ['pointerdown', 'mousedown', 'touchstart', 'touchend', 'click']) {
    bar.addEventListener(type, (e) => {
      e.preventDefault()
      e.stopPropagation()
    }, { passive: false })
  }

  // iOS overlays the keyboard on the page; only visualViewport reveals its top edge.
  const place = () => {
    const vv = window.visualViewport
    bar.style.width = `${vv.width}px`
    bar.style.transform =
      `translate(${vv.offsetLeft}px, ${vv.offsetTop + vv.height - HEIGHT}px)`
  }

  let hideTimer
  const update = () => {
    clearTimeout(hideTimer)
    if (isTouch() && isBlockEditor(document.activeElement)) {
      place()
      bar.classList.add('visible')
    } else {
      // Indenting briefly swaps the textarea; wait so the bar does not flicker.
      hideTimer = setTimeout(() => bar.classList.remove('visible'), 250)
    }
  }

  document.addEventListener('focusin', update, { signal })
  document.addEventListener('focusout', () => setTimeout(update), { signal })
  window.visualViewport.addEventListener('resize', place, { signal })
  window.visualViewport.addEventListener('scroll', place, { signal })

  document.head.append(style)
  document.body.append(bar)
  update()

  window.__lsKbToolbar = {
    destroy() {
      abort.abort()
      clearTimeout(hideTimer)
      bar.remove()
      style.remove()
    },
  }
})()
