/* Verifies the requested changes against the live page over CDP.
   Usage: node verify.js  (needs `node serve.js` running on :4173) */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT = path.join(__dirname, '_shots');
const URL = process.env.TARGET || 'http://127.0.0.1:4173/';
const PORT = 9341;

fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${path.join(OUT, 'profile')}`,
    '--window-size=1600,1000', 'about:blank',
  ], { stdio: 'ignore' });

  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) break; } catch {}
    await sleep(250);
  }

  const tabs = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  let id = 0; const pending = new Map(); const errors = [];

  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
  };
  await new Promise(r => { ws.onopen = r; });

  const send = (method, params = {}) => new Promise(res => {
    const mid = ++id; pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.value;
  const viewport = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 640 });
  const shot = async name => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(data, 'base64'));
  };
  const nav = async () => { await send('Page.navigate', { url: URL }); await sleep(3000); };
  const scrollTo = async y => { await ev(`window.scrollTo({top:${y},behavior:'instant'});'ok'`); await sleep(800); };

  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

  const report = {};

  /* ── desktop ── */
  await viewport(1600, 1000);
  await nav();

  /* 1. no em dashes anywhere in rendered text */
  report.emDashInText = await ev(`
    (() => {
      const t = document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label],[alt],[title]')]
        .map(el => (el.getAttribute('aria-label')||'') + (el.getAttribute('alt')||'') + (el.getAttribute('title')||'')).join(' ');
      return [...t].filter(c => c === '\\u2014' || c === '\\u2013').length;
    })()
  `);

  /* 2. vocabulary */
  const text = await ev('document.body.innerText');
  const heads = await ev(`[...document.querySelectorAll('.shead__title')].map(h => h.textContent.trim())`);
  report.vocab = {
    selectedEdits: heads[0] === 'Selected edits',
    editSheet: heads[1] === 'The edit sheet',
    howIEdit: heads[2] === 'How I edit',
    navEdited: text.includes('EDITED'),
    navContact: text.includes('CONTACT'),
    noCutsWord: !/\bCUT SHEET\b|\bSELECTED CUTS\b|\bHOW I CUT\b/i.test(text),
    bookAnEditGone: !/BOOK AN EDIT/i.test(text),
  };

  /* 3. featured order 1..4 */
  report.featured = await ev(`
    [...document.querySelectorAll('.cut')].map(c => ({
      idx: c.querySelector('.cut__idx')?.textContent,
      title: c.querySelector('.cut__title')?.textContent.trim(),
      id: c.querySelector('[data-video]')?.dataset.video
    }))
  `);

  /* 4. edit sheet order = newest to oldest */
  report.sheetOrder = await ev(`
    [...document.querySelectorAll('.tl__seg')].map(s => ({
      i: s.querySelector('.tl__seg-idx')?.textContent,
      id: s.dataset.video,
      aria: s.getAttribute('aria-label')
    }))
  `);
  report.orderedNewestFirst = await ev(`
    (() => {
      const expect = ['l4Yd9vW9l9E','r_dBz_KZU-o','4P46_uLBpRs','CVopB5l7lRw','VzU3Qt2PUdY',
                      'bHlSLmEs-ek','iGnGBGREPOU','KkJwcGM33Dg','tb-he_xd7dU','QkhtLvemL8w',
                      'eY-NkaOKeuI','-xEvfe9MLEc','8FfbtylcbTk','cyxKTMmuq6Y','JfFweZ4OSk4'];
      const got = [...document.querySelectorAll('.tl__seg')].map(s => s.dataset.video);
      const gotList = [...document.querySelectorAll('.row')].map(r => r.querySelector('[data-video]').dataset.video);
      return { timeline: JSON.stringify(got) === JSON.stringify(expect),
               list: JSON.stringify(gotList) === JSON.stringify(expect) };
    })()
  `);

  /* 5. numbers + removed items */
  report.copy = {
    videosEdited600: await ev(`[...document.querySelectorAll('.stat')].some(s => /600/.test(s.innerText) && /VIDEOS EDITED/.test(s.innerText))`),
    cursorElementGone: await ev(`document.querySelector('#cursor') === null`),
    noSoftwareLine: await ev(`!/davinci|premiere/i.test(document.body.innerText)`),
    noStatusLine: await ev(`!/taking 2 projects/i.test(document.body.innerText)`),
    quickTurnaround: await ev(`/fast turnaround|quick turnaround/i.test(document.body.innerText)`),
    discordHandle: await ev(`document.body.innerText.includes('ciolly')`),
    discordLink: await ev(`[...document.querySelectorAll('a[href]')].some(a => a.href.includes('discord'))`),
    noEmailLink: await ev(`![...document.querySelectorAll('a[href^="mailto"]')].length`),
    // no card may print its runtime twice (e.g. a "43 min" tag beside "43:12")
    noDuplicateBadges: await ev(`
      [...document.querySelectorAll('.cut')].every(c => {
        const b = [...c.querySelectorAll('.badge')].map(x => x.textContent.trim().toLowerCase());
        return b.length === new Set(b).size;
      })
    `),
    noRuntimeTag: await ev(`
      [...document.querySelectorAll('.cut__badges')].every(el =>
        !/^\\s*\\d+\\s*(m|min|mins|minute|minutes)\\s*$/i.test(
          [...el.querySelectorAll('.badge--amber')].map(b => b.textContent).join('')
        )
      )
    `),
  };

  /* 6. layout integrity */
  report.layout = {
    cards: await ev(`[...document.querySelectorAll('.cut')].map(c => { const r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),y:Math.round(r.y+scrollY)}; })`),
    overflowDesktop: await ev(`({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})`),
    brokenImages: await ev(`[...document.images].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src)`),
  };

  await shot('v-desktop-hero');
  await scrollTo(760); await shot('v-desktop-work');

  const sheetY = await ev(`Math.round(document.querySelector('#sheet').getBoundingClientRect().top + scrollY)`);
  await scrollTo(sheetY); await shot('v-desktop-sheet');

  // hover segment 3 to confirm readout still works
  const box = await ev(`(()=>{const b=document.querySelectorAll('.tl__seg')[2].getBoundingClientRect();return{x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)};})()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y, buttons: 0 });
  await sleep(900);
  report.readout = await ev(`document.querySelector('#tlReadoutTitle').textContent + ' | ' + document.querySelector('#tlReadoutTc').textContent`);
  await shot('v-desktop-sheet-hover');

  // list view
  await ev(`document.querySelector('[data-view="list"]').click();'ok'`);
  await sleep(900);
  await shot('v-desktop-list');
  report.listRows = await ev(`document.querySelectorAll('.row').length`);
  await ev(`document.querySelector('[data-view="timeline"]').click();'ok'`);

  const collabY = await ev(`Math.round(document.querySelector('#collab').getBoundingClientRect().top + scrollY)`);
  await scrollTo(collabY); await shot('v-desktop-collab');

  await scrollTo(await ev('document.documentElement.scrollHeight')); await sleep(900);
  await shot('v-desktop-contact');

  // player
  await ev(`window.scrollTo({top:0,behavior:'instant'});'ok'`); await sleep(600);
  await ev(`document.querySelector('.cut__btn').click();'ok'`); await sleep(2200);
  report.player = {
    open: await ev(`!document.querySelector('#lightbox').hidden`),
    title: await ev(`document.querySelector('#lbTitle').textContent`),
    src: await ev(`document.querySelector('#lbFrame iframe')?.src`),
  };
  await shot('v-desktop-player');
  await ev(`document.querySelector('.lightbox__close').click();'ok'`); await sleep(400);

  /* ── mobile ── */
  await viewport(390, 844);
  await nav();
  await shot('v-mobile-hero');
  report.mobile = {
    overflow: await ev(`({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})`),
    timelineScrolls: await ev(`(()=>{const t=document.querySelector('.tl');return t.scrollWidth>t.clientWidth;})()`),
  };
  await scrollTo(760); await shot('v-mobile-work');
  await scrollTo(await ev(`Math.round(document.querySelector('#sheet').getBoundingClientRect().top + scrollY)`)); await shot('v-mobile-sheet');
  await scrollTo(await ev(`Math.round(document.querySelector('#contact').getBoundingClientRect().top + scrollY)`)); await shot('v-mobile-contact');

  report.consoleErrors = errors;
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));

  console.log(JSON.stringify(report, null, 2));
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { console.error('FAILED', e); process.exit(1); });
