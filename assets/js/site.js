/* =========================================================================
   Payvo site script. Progressive enhancement only — the page reads fine
   with this file missing.
   ========================================================================= */
(() => {
  'use strict'

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const $ = (sel, root = document) => root.querySelector(sel)
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel))

  /* ---------- Shared helpers ---------- */
  const fmtPKR = (n) => 'Rs ' + Math.round(n).toLocaleString('en-PK')
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

  /** Count a figure from one value to another; instant under reduced motion. */
  const animateTo = (el, from, to, suffix = '') => {
    if (!el) return
    if (reduceMotion || from === to) {
      el.textContent = fmtPKR(to) + suffix
      return
    }
    const start = performance.now()
    const dur = 700
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur)
      const eased = 1 - Math.pow(1 - t, 3)
      el.textContent = fmtPKR(from + (to - from) * eased) + suffix
      if (t < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }

  /** Prepend a ledger row to a phone mock list, keeping it at three rows. */
  const prependRow = (list, { who, type, amount, meta = 'Just now', badge }) => {
    if (!list) return
    const polarity = type === 'in' ? 'is-in' : 'is-out'
    const row = document.createElement('li')
    row.style.animation = 'fade-up .5s var(--ease-out) both'
    const initial = (badge || who).charAt(0).toUpperCase()
    row.innerHTML =
      '<span class="ph-avatar ' + polarity + '">' + initial + '</span>' +
      '<span class="ph-row-mid"><b>' + who + '</b><small>' + meta + '</small></span>' +
      '<span class="ph-amt num ' + polarity + '">' +
      (type === 'in' ? '+' : '\u2212') + ' ' + fmtPKR(amount) + '</span>'
    list.insertBefore(row, list.firstChild)
    while (list.children.length > 3) list.lastElementChild.remove()
  }

  /* ---------- Year ---------- */
  const year = $('#year')
  if (year) year.textContent = String(new Date().getFullYear())

  /* ---------- Theme: accent + light/dark ---------- */
  const root = document.documentElement
  const accentBtns = $$('[data-accent-btn]')
  const themeBtns = $$('[data-theme-toggle]')

  const syncAccent = (value) => {
    accentBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.accentBtn === value)))
  }
  const syncTheme = () => {
    const dark = root.dataset.theme === 'dark'
    themeBtns.forEach((b) => {
      b.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme')
      b.setAttribute('title', dark ? 'Light theme' : 'Dark theme')
    })
  }

  syncAccent(root.dataset.accent || 'jade')
  syncTheme()

  accentBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.accentBtn
      root.dataset.accent = value
      try {
        localStorage.setItem('payvo-accent', value)
      } catch (e) {
        /* private mode — still applies for this view */
      }
      syncAccent(value)
    })
  })

  themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
      root.dataset.theme = next
      try {
        localStorage.setItem('payvo-theme', next)
      } catch (e) {
        /* private mode */
      }
      syncTheme()
    })
  })

  /* ---------- Nav: scrolled state ---------- */
  const nav = $('#nav')
  if (nav) {
    const sync = () => nav.classList.toggle('is-scrolled', window.scrollY > 8)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
  }

  /* ---------- Nav: mobile sheet ---------- */
  const burger = $('#nav-burger')
  const sheet = $('#nav-sheet')
  if (burger && sheet) {
    const setOpen = (open) => {
      sheet.hidden = !open
      burger.setAttribute('aria-expanded', String(open))
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
      document.body.classList.toggle('menu-open', open)
    }
    burger.addEventListener('click', () => setOpen(sheet.hidden))
    sheet.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false)
    })
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !sheet.hidden) {
        setOpen(false)
        burger.focus()
      }
    })
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900 && !sheet.hidden) setOpen(false)
    })
  }

  /* ---------- Nav: scroll progress ---------- */
  const progress = $('#nav-progress')
  if (progress) {
    let ticking = false
    const sync = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      progress.style.transform = `scaleX(${ratio})`
      ticking = false
    }
    sync()
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return
        ticking = true
        requestAnimationFrame(sync)
      },
      { passive: true }
    )
    window.addEventListener('resize', sync)
  }

  /* ---------- Nav: scroll-spy ---------- */
  const navLinks = $$('#nav-links a')
  if (navLinks.length && 'IntersectionObserver' in window) {
    const targets = navLinks
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean)
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const id = `#${entry.target.id}`
          navLinks.forEach((a) => {
            const active = a.getAttribute('href') === id
            a.classList.toggle('is-current', active)
            if (active) a.setAttribute('aria-current', 'true')
            else a.removeAttribute('aria-current')
          })
        })
      },
      { rootMargin: '-45% 0px -50% 0px' }
    )
    targets.forEach((t) => spy.observe(t))
  }

  /* ---------- Hero: notifications become ledger rows ---------- */
  const heroNotif = $('#hero-notif')
  if (heroNotif) {
    const msgEl = $('#hero-notif-msg')
    const srcEl = $('#hero-notif-src')
    const check = $('#hero-notif-check')
    const balEl = $('#hero-balance')
    const inEl = $('#hero-in')
    const outEl = $('#hero-out')
    const rowsEl = $('#hero-rows')

    const feed = [
      { src: 'Easypaisa', type: 'in', who: 'Bilal Ahmed', amount: 2500 },
      { src: 'NayaPay', type: 'out', who: 'Foodpanda', amount: 1250 },
      { src: 'Easypaisa', type: 'in', who: 'Sana Malik', amount: 5000 },
    ]
    const state = { bal: 3948, inc: 1500, out: 550 }
    let i = 0

    const commit = (d) => {
      const oldBal = state.bal
      const oldIn = state.inc
      const oldOut = state.out
      state.bal += d.type === 'in' ? d.amount : -d.amount
      if (d.type === 'in') state.inc += d.amount
      else state.out += d.amount

      animateTo(balEl, oldBal, state.bal, '.00')
      animateTo(inEl, oldIn, state.inc)
      animateTo(outEl, oldOut, state.out)
      prependRow(rowsEl, d)
    }

    const cycle = async () => {
      const d = feed[i++ % feed.length]
      if (srcEl) srcEl.textContent = d.src + ' · now'
      if (msgEl) {
        msgEl.textContent =
          d.type === 'in'
            ? 'You received ' + fmtPKR(d.amount) + ' from ' + d.who
            : 'Payment of ' + fmtPKR(d.amount) + ' to ' + d.who + ' was successful'
      }
      heroNotif.classList.add('is-shown')
      await wait(reduceMotion ? 400 : 900)
      if (check) check.classList.add('is-popped')
      await wait(reduceMotion ? 1200 : 1500)
      commit(d)
      await wait(2600)
      if (check) check.classList.remove('is-popped')
      heroNotif.classList.remove('is-shown')
      await wait(900)
    }

    // First drop a beat after load so the page has settled.
    setTimeout(() => {
      cycle().catch(() => {})
      if (!reduceMotion) setInterval(() => cycle().catch(() => {}), 7200)
    }, 1200)
  }

  /* ---------- Live demo: three simulations ---------- */
  const demoBtns = $$('[data-sim]')
  if (demoBtns.length) {
    const log = $('#demo-log')
    const phone = {
      balEl: $('#demo-bal'),
      inEl: $('#demo-in'),
      outEl: $('#demo-out'),
      rowsEl: $('#demo-rows'),
      notif: $('#demo-notif'),
      srcEl: $('#demo-notif-src'),
      msgEl: $('#demo-notif-msg'),
      check: $('#demo-notif-check'),
      appIcon: $('#demo-notif-app'),
    }
    const state = { bal: 3948, inc: 1500, out: 550 }
    let busy = false

    const addLog = (html, cls = '') => {
      if (!log) return
      const line = document.createElement('div')
      line.className = 'log-line ' + cls
      line.innerHTML = html
      log.appendChild(line)
      while (log.children.length > 7) log.firstElementChild.remove()
    }

    const RECV = ['Zara Sheikh', 'Hamza Tariq', 'Ayesha Khan', 'Ahmed Raza']
    const SENT = ['Electricity Bill', 'Internet Bill', 'Grocery Store', 'Mobile Load']
    const CASH = ['Chai', 'Rickshaw', 'Street food', 'Parking']
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
    const randAmount = (min, max) => Math.floor(Math.random() * (max - min)) + min

    const commit = (d) => {
      const oldBal = state.bal
      const oldIn = state.inc
      const oldOut = state.out
      state.bal += d.type === 'in' ? d.amount : -d.amount
      if (d.type === 'in') state.inc += d.amount
      else state.out += d.amount

      animateTo(phone.balEl, oldBal, state.bal, '.00')
      animateTo(phone.inEl, oldIn, state.inc)
      animateTo(phone.outEl, oldOut, state.out)
      prependRow(phone.rowsEl, d)
    }

    const dropNotif = async (d) => {
      if (!phone.notif) return
      if (phone.srcEl) phone.srcEl.textContent = d.src + ' · now'
      if (phone.msgEl) phone.msgEl.textContent = d.message
      phone.notif.classList.add('is-shown')
      await wait(reduceMotion ? 300 : 850)
      if (phone.check) phone.check.classList.add('is-popped')
      await wait(reduceMotion ? 600 : 1100)
    }

    const dismissNotif = async () => {
      if (!phone.notif) return
      if (phone.check) phone.check.classList.remove('is-popped')
      phone.notif.classList.remove('is-shown')
      await wait(500)
    }

    const run = async (sim) => {
      if (busy) return
      busy = true
      demoBtns.forEach((b) => (b.disabled = true))

      if (sim === 'cash') {
        // No notification — this is the manual-entry path.
        const who = pick(CASH)
        const amount = randAmount(60, 480)
        addLog('<span class="lg-warn">Manual entry</span> · ' + who + ' · Rs ' + amount.toLocaleString('en-PK'))
        await wait(450)
        addLog('Picked category <span class="lg-accent">Food</span> · saved to ledger', 'is-dim')
        await wait(500)
        commit({ type: 'out', who, amount, meta: 'Cash · just now' })
        addLog('<span class="lg-out">− Rs ' + amount.toLocaleString('en-PK') + '</span> logged by hand')
      } else {
        const type = sim === 'sent' ? 'out' : 'in'
        const src = sim === 'sent' ? 'NayaPay' : 'Easypaisa'
        const who = sim === 'sent' ? pick(SENT) : pick(RECV)
        const amount = randAmount(200, 5000)
        const message =
          type === 'in'
            ? 'You have received Rs ' + amount.toLocaleString('en-PK') + ' from ' + who
            : 'Payment of Rs ' + amount.toLocaleString('en-PK') + ' to ' + who + ' was successful'

        addLog('<span class="' + (type === 'in' ? 'lg-in' : 'lg-out') + '">' + src + ' notification intercepted</span>')
        await wait(380)
        addLog('Parsing: "' + message + '"', 'is-dim')
        await wait(520)
        addLog(
          'Extracted <span class="lg-accent">Rs ' + amount.toLocaleString('en-PK') + '</span> · party · direction',
          'is-dim'
        )

        await dropNotif({ src, message })
        commit({ type, who, amount })
        addLog('<span class="lg-in">✓ Filed in your ledger</span>')
        await wait(1400)
        await dismissNotif()
      }

      demoBtns.forEach((b) => (b.disabled = false))
      busy = false
    }

    demoBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        run(btn.dataset.sim).catch(() => {
          busy = false
          demoBtns.forEach((b) => (b.disabled = false))
        })
      })
    })
  }

  /* ---------- Release info from update.json ---------- */
  const metaEl = $('#apk-meta')
  const releaseVersion = $('#release-version')
  const releaseNotes = $('#release-notes')
  const footVersion = $('#foot-version')
  if ((metaEl || releaseVersion || releaseNotes) && window.fetch) {
    fetch('update.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((manifest) => {
        if (!manifest || !manifest.versionName) return

        if (metaEl) {
          const name = (manifest.apkUrl || '').split('/').pop() || 'Payvo.apk'
          const parts = [name]
          if (manifest.sizeBytes) {
            parts.push('~' + (manifest.sizeBytes / 1024 / 1024).toFixed(1) + ' MB')
          }
          parts.push('v' + manifest.versionName)
          parts.push('Android 8.0+')
          metaEl.innerHTML = parts.map((t) => '<span>' + t + '</span>').join('<i>·</i>')
        }
        if (releaseVersion) releaseVersion.textContent = 'v' + manifest.versionName
        if (releaseNotes && manifest.notes) releaseNotes.textContent = manifest.notes
        if (footVersion) footVersion.textContent = 'v' + manifest.versionName
      })
      .catch(() => {
        /* keep the static fallback */
      })
  }

  /* ---------- Scroll reveal ---------- */
  const revealEls = $$('[data-reveal]')
  if (revealEls.length && 'IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          io.unobserve(entry.target)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    )
    revealEls.forEach((el) => io.observe(el))
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'))
  }
})()
