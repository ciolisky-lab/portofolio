/* ═══════════════════════════════════════════════════════════════════
   CIOLISKY / portfolio behaviour
   Everything renders from one dataset so the edit sheet, the featured
   grid and the player can never drift out of sync.
   ═══════════════════════════════════════════════════════════════════ */

(() => {
  'use strict';

  /* ── data ─────────────────────────────────────────────────────────
     Source: the "edited by me" YouTube playlist
     (PLKBRKosbwZX8weezO2cJXVNUF3lLxguBt). Views pulled 10 Dec 2026.
     Order: newest first. The edit sheet renders in this order.         */
  const THUMB = 'assets/thumbs/';

  const VIDEOS = [
    // Dec 2026
    { id:'l4Yd9vW9l9E', title:'People Will Make Hearts of Iron 4 Mods About ANYTHING Nowadays…', channel:'John Parker 117', secs:2810, views:16374, date:'Dec 2026', tag:'guest channel' },
    { id:'r_dBz_KZU-o', title:'Afghanistan Can Form the Great Yuan Now…',           channel:'kristibbs',      secs:1911, views:0,      date:'Dec 2026', tag:'newest' },
    // Sep 2026
    { id:'4P46_uLBpRs', title:'San Marino World Conquest.',                        channel:'kristibbs',      secs:2035, views:129923, date:'Sep 2026', tag:'129K' },
    // Aug 2026
    { id:'CVopB5l7lRw', title:'The Most Boring Nation in the Game is Finally Worth Playing', channel:'kristibbs', secs:1560, views:80711, date:'Aug 2026', tag:'' },
    { id:'VzU3Qt2PUdY', title:'I Solved all the Problems in the Middle East… with Communism.', channel:'kristibbs', secs:2218, views:37351, date:'Aug 2026', tag:'' },
    // Jul 2026
    { id:'bHlSLmEs-ek', title:'Manifesting Romanian Destiny in HOI4',               channel:'kristibbs',      secs:1696, views:40255,  date:'Jul 2026', tag:'' },
    { id:'iGnGBGREPOU', title:'Playing as the Czechoslovak Legion in HOI4 is PURE INSANITY', channel:'kristibbs', secs:3392, views:66206, date:'Jul 2026', tag:'' },
    // Jun 2026
    { id:'KkJwcGM33Dg', title:'The Best Polish Formable Nation Nobody is Forming',  channel:'kristibbs',      secs:1588, views:28237,  date:'Jun 2026', tag:'' },
    // May 2026
    { id:'tb-he_xd7dU', title:'I Started the Ragnarok in HOI4.',                    channel:'kristibbs',      secs:1351, views:55733,  date:'May 2026', tag:'' },
    { id:'QkhtLvemL8w', title:'My Cruelest World Conquest…',                       channel:'kristibbs',      secs:1720, views:123032, date:'May 2026', tag:'' },
    { id:'eY-NkaOKeuI', title:'The New Czech DLC is something else…',               channel:'kristibbs',      secs:1682, views:18666,  date:'May 2026', tag:'' },
    // Apr 2026
    { id:'-xEvfe9MLEc', title:'Conquering the World as a Cowboy Nation in HOI4 Kaiserredux', channel:'kristibbs', secs:2592, views:53786, date:'Apr 2026', tag:'' },
    { id:'8FfbtylcbTk', title:'Liechtenstein World Conquest.',                      channel:'kristibbs',      secs:1574, views:42735,  date:'Apr 2026', tag:'' },
    // Mar 2026
    { id:'cyxKTMmuq6Y', title:'I Conquered The World as CAVEMEN in HOI4!',          channel:'kristibbs',      secs:1258, views:66573,  date:'Mar 2026', tag:'' },
    { id:'JfFweZ4OSk4', title:'When Iran locks in in HOI4…',                        channel:'kristibbs',      secs:1493, views:33770,  date:'Mar 2026', tag:'' },
  ];

  /* the four featured edits, in the client's ranking */
  const FEATURED = [
    { id:'QkhtLvemL8w', note:'A 28 minute build where the payoff actually earns the setup.' },
    { id:'tb-he_xd7dU', note:'Built for momentum: every beat lands inside 22 minutes.' },
    { id:'VzU3Qt2PUdY', note:'The hardest kind of episode to pace, made to feel effortless.' },
    { id:'-xEvfe9MLEc', note:'43 minutes of open sandbox, held together by one storyline.' },
  ];

  const byId = id => VIDEOS.find(v => v.id === id);

  /* ── helpers ─────────────────────────────────────────────────── */
  const pad = n => String(n).padStart(2, '0');

  const fmtNum = n => n.toLocaleString('en-US');

  /** 1911s -> "31:51" */
  const fmtDuration = s => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

  /** elapsed seconds -> "00:12:34:16" (24 fps timecode) */
  const fmtTimecode = secs => {
    const f = Math.floor((secs % 1) * 24);
    const h = Math.floor(secs / 3600);
    const m = Math.floor(secs / 60) % 60;
    const s = Math.floor(secs) % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(f)}`;
  };

  const fmtViews = n => {
    if (!n) return 'just dropped';
    if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M views`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K views`;
    return `${n} views`;
  };

  const esc = str => String(str).replace(/[&<>"']/g, c => (
    { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]
  ));

  const watchUrl = id => `https://www.youtube.com/watch?v=${id}`;
  const thumbUrl = id => `${THUMB}${id}.jpg`;

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* total views across the reel (only counted videos) */
  const TOTAL_VIEWS = VIDEOS.reduce((sum, v) => sum + v.views, 0);

  /* ═══ 1. hero frame strip ═════════════════════════════════════ */
  const initHeroStrip = () => {
    const cols = [$('#stripCol'), $('#stripColB'), $('#stripColC')].filter(Boolean);
    if (!cols.length) return;

    // three vertical passes of real thumbnails, strongest art first
    const order = ['4P46_uLBpRs', 'QkhtLvemL8w', 'CVopB5l7lRw', 'iGnGBGREPOU',
                   'KkJwcGM33Dg', '-xEvfe9MLEc', 'bHlSLmEs-ek', 'VzU3Qt2PUdY',
                   'tb-he_xd7dU', 'cyxKTMmuq6Y', '8FfbtylcbTk', 'JfFweZ4OSk4'];

    cols.forEach((col, ci) => {
      // each column repeats the strip offset so it feels continuous
      const pool = ci === 0 ? order.slice(0, 4)
                 : ci === 1 ? order.slice(3, 7)
                 : order.slice(6, 11);
      col.innerHTML = pool.concat(pool).map((id, i) => `
        <img src="${thumbUrl(id)}" alt="" width="640" height="360"
             loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async">
      `).join('');
    });
  };

  /* ═══ 2. ticker seam ══════════════════════════════════════════ */
  const initTicker = () => {
    const track = $('#tickerTrack');
    if (!track) return;
    // two identical halves -> translateX(-50%) loops seamlessly
    track.innerHTML = track.innerHTML + track.innerHTML;
  };

  /* ═══ 3. featured edits ═══════════════════════════════════════ */

  /* a tag is meant to add information the duration badge doesn't already
     carry, so a runtime like "43 min" would just print the time twice */
  const isRuntimeTag = tag => /^\s*\d+\s*(m|min|mins|minute|minutes)\s*$/i.test(tag || '');

  const renderCuts = () => {
    const wrap = $('#cuts');
    if (!wrap) return;

    wrap.innerHTML = FEATURED.map((f, i) => {
      const v = byId(f.id);
      const isLead = i === 0;
      const tag = v.tag && !isRuntimeTag(v.tag) ? v.tag : '';
      return `
      <figure class="cut ${isLead ? 'cut--lead reveal' : 'reveal'}" style="--d:${i * 90}ms">
        <button class="cut__btn" type="button"
                data-video="${v.id}"
                aria-label="Play ${esc(v.title)}, ${esc(v.channel)}, ${fmtDuration(v.secs)}">
          <div class="cut__media">
            <img class="cut__img" src="${thumbUrl(v.id)}" alt="Thumbnail for ${esc(v.title)}"
                 width="1280" height="720" ${i > 1 ? 'loading="lazy"' : ''} decoding="async">
            <span class="cut__play" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="18" height="18"><path d="M3.5 1.6 13.4 8 3.5 14.4Z"/></svg>
            </span>
            <span class="cut__badges">
              ${tag ? `<span class="badge badge--amber">${esc(tag)}</span>` : ''}
              <span class="badge">${fmtDuration(v.secs)}</span>
            </span>
          </div>
          <div class="cut__body">
            <span class="cut__idx" aria-hidden="true">${pad(i + 1)}</span>
            <div>
              <h3 class="cut__title">${esc(v.title)}</h3>
              <p class="cut__meta">
                <span>${esc(v.channel)}</span>
                <span class="sep" aria-hidden="true"></span>
                <span class="cut__views">${fmtViews(v.views)}</span>
                <span class="sep" aria-hidden="true"></span>
                <span>${esc(v.date)}</span>
              </p>
              ${isLead ? `<p class="cut__note">${esc(f.note)}</p>` : ''}
            </div>
            <span class="cut__arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 18 18 6M9 6h9v9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
            </span>
          </div>
        </button>
      </figure>`;
    }).join('');
  };

  /* ═══ 4. edit sheet, timeline view ════════════════════════════ */
  const renderTimeline = () => {
    const track = $('#tlTrack');
    const ruler = $('#tlRuler');
    if (!track) return;

    const maxSecs = Math.max(...VIDEOS.map(v => v.secs));

    /* ruler: whole timeline = the longest cut */
    let marks = '';
    for (let m = 0; m <= 60; m += 5) {
      const left = (m * 60 / maxSecs) * 100;
      if (left > 100) break;
      marks += `<i style="left:${left}%"></i>`;
      if (m % 10 === 0) marks += `<span style="left:${left}%">${pad(m)}:00</span>`;
    }
    ruler.innerHTML = marks;

    /* segments: equal base width, runtime-weighted expansion on hover */
    track.innerHTML = VIDEOS.map((v, i) => {
      const grow = (v.secs / maxSecs) * 2.4 + 1;
      return `
      <a class="tl__seg ${i === 0 ? 'tl__seg--lead' : ''}"
         role="listitem" href="${watchUrl(v.id)}"
         data-video="${v.id}" data-secs="${v.secs}"
         style="--grow:${grow.toFixed(2)}"
         aria-label="${esc(v.title)}, ${fmtDuration(v.secs)}, ${fmtViews(v.views)}">
        <img class="tl__seg-img" src="${thumbUrl(v.id)}" alt="" loading="lazy" decoding="async" width="640" height="360">
        <span class="tl__seg-meta">
          <span class="tl__seg-idx">${pad(i + 1)}</span>
          <span class="tl__seg-dur">${fmtDuration(v.secs)}</span>
          <span class="tl__seg-name">${esc(v.title)}</span>
        </span>
      </a>`;
    }).join('');

    /* hover / focus readout */
    const readTc    = $('#tlReadoutTc');
    const readTitle = $('#tlReadoutTitle');
    const playhead  = $('#tlPlayhead');
    const tl        = $('.tl');

    const showReadout = seg => {
      const v = byId(seg.dataset.video);
      readTc.textContent = fmtDuration(v.secs);
      readTitle.textContent = v.title;
      if (playhead && tl) {
        const segRect = seg.getBoundingClientRect();
        const tlRect  = tl.getBoundingClientRect();
        playhead.style.left = `${segRect.left - tlRect.left + segRect.width / 2}px`;
        playhead.classList.add('is-on');
      }
      $$('.tl__seg', track).forEach(s => s.classList.toggle('is-active', s === seg));
    };

    const clearReadout = () => {
      readTc.textContent = fmtDuration(Math.max(...VIDEOS.map(v => v.secs)));
      readTitle.textContent = 'Hover an edit to inspect';
      playhead && playhead.classList.remove('is-on');
      $$('.tl__seg', track).forEach(s => s.classList.remove('is-active'));
    };

    $$('.tl__seg', track).forEach(seg => {
      seg.addEventListener('mouseenter', () => showReadout(seg));
      seg.addEventListener('focus', () => showReadout(seg));
    });

    track.addEventListener('mouseleave', clearReadout);
    track.addEventListener('focusout', e => {
      if (!track.contains(e.relatedTarget)) clearReadout();
    });

    clearReadout();
  };

  /* ═══ 5. edit sheet, list view ════════════════════════════════ */
  const renderList = () => {
    const list = $('#sheetList');
    if (!list) return;

    list.innerHTML = VIDEOS.map((v, i) => `
      <div class="row reveal" role="listitem" style="--d:${Math.min(i * 40, 320)}ms">
        <span class="row__idx" aria-hidden="true">${pad(i + 1)}</span>
        <img class="row__thumb" src="${thumbUrl(v.id)}" alt="" width="176" height="99" loading="lazy" decoding="async">
        <div class="row__title">
          ${esc(v.title)}
          <small>${esc(v.channel)}${v.tag ? ' · ' + esc(v.tag) : ''}</small>
        </div>
        <span class="row__cell">${fmtDuration(v.secs)}</span>
        <span class="row__cell row__cell--views">${fmtViews(v.views)}</span>
        <span class="row__cell row__cell--date row__cell--muted">${esc(v.date)}</span>
        <button class="row__play" type="button" data-video="${v.id}"
                aria-label="Play ${esc(v.title)}">
          <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true"><path d="M3.5 1.6 13.4 8 3.5 14.4Z" fill="currentColor"/></svg>
          <span>play</span>
        </button>
      </div>`).join('');
  };

  /* ═══ 6. view toggle ══════════════════════════════════════════ */
  const initViewToggle = () => {
    const wrap = $('#sheetWrap');
    const btns = $$('.viewtoggle__btn');
    if (!wrap || !btns.length) return;

    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        wrap.dataset.view = view;
        btns.forEach(b => {
          const on = b === btn;
          b.classList.toggle('is-on', on);
          b.setAttribute('aria-pressed', String(on));
        });
        observeReveals();
      });
    });
  };

  /* ═══ 7. player overlay ═══════════════════════════════════════ */
  let lastFocus = null;
  let lightbox, lbFrame, lbTitle, lbMeta, lbLink;

  const openPlayer = id => {
    const v = byId(id);
    if (!v || !lightbox) return;

    lastFocus = document.activeElement;
    lbTitle.textContent = v.title;
    lbMeta.textContent = `${v.channel} · ${fmtDuration(v.secs)} · ${fmtViews(v.views)}`;
    lbLink.href = watchUrl(v.id);
    lbFrame.innerHTML = `<iframe
        src="https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&modestbranding=1"
        title="${esc(v.title)}"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;

    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    // focus the panel itself so a mouse-open doesn't paint a focus ring on the X
    const panel = $('.lightbox__panel');
    if (panel) {
      panel.setAttribute('tabindex', '-1');
      panel.focus({ preventScroll: true });
    }
  };

  const closePlayer = () => {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    lbFrame.innerHTML = '';
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  };

  const initPlayer = () => {
    lightbox = $('#lightbox');
    if (!lightbox) return;
    lbFrame = $('#lbFrame');
    lbTitle = $('#lbTitle');
    lbMeta  = $('#lbMeta');
    lbLink  = $('#lbLink');

    // delegated: any [data-video] opens, any [data-close] closes
    document.addEventListener('click', e => {
      const opener = e.target.closest('[data-video]');
      if (opener) { e.preventDefault(); openPlayer(opener.dataset.video); return; }
      if (e.target.closest('[data-close]')) { e.preventDefault(); closePlayer(); }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closePlayer();
      // focus trap
      if (e.key === 'Tab' && lightbox && !lightbox.hidden) {
        const f = $$('button, a[href], iframe, [tabindex]:not([tabindex="-1"])', lightbox)
          .filter(el => el.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  };

  /* ═══ 8. scroll: progress rail + timecode ════════════════════ */
  const initScrollFx = () => {
    const fill     = $('#railFill');
    const head     = $('#railHead');
    const progress = $('#progress');
    const time     = $('#railTime');

    let ticking = false;

    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;

      if (fill)  fill.style.width = `${ratio * 100}%`;
      if (head)  head.style.left  = `${ratio * 100}%`;
      if (progress) progress.style.width = `${ratio * 100}%`;

      // pretend the page is a 75-minute timeline at 24fps
      if (time) time.textContent = fmtTimecode(ratio * 75 * 60);

      ticking = false;
    };

    const request = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(onScroll);
    };

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request, { passive: true });
    onScroll();
  };

  /* ── reveal on scroll ──────────────────────────────────────── */
  let revealObserver = null;

  const observeReveals = () => {
    const nodes = $$('.reveal:not(.is-revealed)');
    if (!nodes.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      nodes.forEach(n => n.classList.add('is-revealed'));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const delay = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
          setTimeout(() => el.classList.add('is-revealed'), delay);
          revealObserver.unobserve(el);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    }

    nodes.forEach((n, i) => {
      if (!n.style.getPropertyValue('--d')) n.style.setProperty('--d', `${(i % 4) * 70}ms`);
      revealObserver.observe(n);
    });
  };

  /* ── count-up numbers ─────────────────────────────────────── */
  const initCounters = () => {
    const els = $$('[data-count]');
    if (!els.length) return;

    // start from the true value so the number is never wrong mid-animation
    els.forEach(el => { el.textContent = fmtNum(parseInt(el.dataset.count, 10)); });

    const run = el => {
      const target = parseInt(el.dataset.count, 10);
      if (reduceMotion) return;
      const dur = 1400;
      const start = performance.now();
      el.textContent = '0';
      const step = now => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmtNum(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = fmtNum(target);
      };
      requestAnimationFrame(step);
    };

    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }

    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.4 });

    els.forEach(el => io.observe(el));
  };

  /* ── section reveal + local anchors ───────────────────────── */
  const initSections = () => {
    $$('.section .shead, .steps, .services, .collab__lead, .collab__side, .contact__title, .contact__row')
      .forEach(el => el.classList.add('reveal'));

    const yr = $('#yr');
    if (yr) yr.textContent = new Date().getFullYear();
  };

  /* ═══ boot ════════════════════════════════════════════════════ */
  const boot = () => {
    initHeroStrip();
    initTicker();
    renderCuts();
    renderTimeline();
    renderList();
    initViewToggle();
    initPlayer();
    initSections();
    initScrollFx();
    observeReveals();
    initCounters();

    // expose the total so the copy and the numbers agree
    document.documentElement.dataset.totalViews = TOTAL_VIEWS;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
