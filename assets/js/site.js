/* =========================================================================
   Payvo site script. Progressive enhancement only — the page reads fine
   with this file missing.
   ========================================================================= */
(() => {
  'use strict'

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const $ = (sel, root = document) => root.querySelector(sel)
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel))

  /* ---------- Year ---------- */
  const year = $('#year')
  if (year) year.textContent = String(new Date().getFullYear())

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
          navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === id))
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
    const fmt = (n) => 'Rs ' + Math.round(n).toLocaleString('en-PK')
    let i = 0

    const animateTo = (el, from, to, suffix) => {
      if (!el) return
      if (reduceMotion) {
        el.textContent = fmt(to) + suffix
        return
      }
      const start = performance.now()
      const dur = 700
      const tick = (now) => {
        const t = Math.min(1, (now - start) / dur)
        const eased = 1 - Math.pow(1 - t, 3)
        el.textContent = fmt(from + (to - from) * eased) + suffix
        if (t < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }

    const commit = (d) => {
      const delta = d.type === 'in' ? d.amount : -d.amount
      const oldBal = state.bal
      state.bal += delta
      if (d.type === 'in') state.inc += d.amount
      else state.out += d.amount

      animateTo(balEl, oldBal, state.bal, '.00')
      animateTo(inEl, state.inc - (d.type === 'in' ? d.amount : 0), state.inc, '')
      animateTo(outEl, state.out - (d.type === 'out' ? d.amount : 0), state.out, '')

      if (!rowsEl) return
      const row = document.createElement('li')
      row.style.animation = 'fade-up .5s var(--ease-out) both'
      row.innerHTML =
        '<span class="ph-avatar ' + (d.type === 'in' ? 'is-in' : 'is-out') + '">' +
        d.who.charAt(0).toUpperCase() +
        '</span><span class="ph-row-mid"><b>' + d.who + '</b><small>Just now</small></span>' +
        '<span class="ph-amt num ' + (d.type === 'in' ? 'is-in' : 'is-out') + '">' +
        (d.type === 'in' ? '+' : '−') + ' ' + fmt(d.amount) + '</span>'
      rowsEl.insertBefore(row, rowsEl.firstChild)
      while (rowsEl.children.length > 3) rowsEl.lastElementChild.remove()
    }

    const cycle = async () => {
      const d = feed[i++ % feed.length]
      if (srcEl) srcEl.textContent = d.src + ' · now'
      if (msgEl) {
        msgEl.textContent =
          d.type === 'in'
            ? 'You received ' + fmt(d.amount) + ' from ' + d.who
            : 'Payment of ' + fmt(d.amount) + ' to ' + d.who + ' was successful'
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

    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    // First drop a beat after load so the page has settled.
    setTimeout(() => {
      cycle().catch(() => {})
      if (!reduceMotion) setInterval(() => cycle().catch(() => {}), 7200)
    }, 1200)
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
