// BETHAL app test, in memory (demo mode: example data in a hidden window, nothing is sent anywhere).
// electron tools/test-app.js <phone|desk|signin> <outdir>
// Serves the app on http://localhost:8765, walks every page, does the main actions, taps every button,
// and saves pictures of each page in <outdir>. Writes <outdir>/result-<mode>.txt; last line PASS or FAIL.
// (signin mode loads the real page without demo: it asks the real sign-in service once, with a made-up address.)
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const [mode, outdir] = process.argv.slice(-2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
});
const log = []; let fails = 0;
const ok = (c, m, x) => { log.push((c ? 'PASS ' : 'FAIL ') + m + (x !== undefined && !c ? ' -> ' + JSON.stringify(x) : '')); if (!c) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  fs.mkdirSync(outdir, { recursive: true });
  await new Promise(r => server.listen(8765, r));
  const size = mode === 'desk' ? [1366, 860] : [390, 844];
  const w = new BrowserWindow({ show: false, width: size[0], height: size[1], useContentSize: true, webPreferences: { offscreen: true } });
  // start clean: an old service worker from an earlier run would otherwise serve old copies of the app
  await w.webContents.session.clearStorageData({ storages: ['serviceworkers', 'cachestorage', 'localstorage', 'indexdb'] });
  await w.webContents.session.clearCache();
  const errs = [];
  w.webContents.on('console-message', (e, lvl, msg) => { if (lvl >= 3 || (lvl >= 2 && !/Electron Security|BETHAL: pull/.test(msg))) errs.push(msg.slice(0, 300)); });
  w.webContents.on('render-process-gone', (e, d) => errs.push('renderer gone ' + d.reason));
  const js = c => w.webContents.executeJavaScript(c);
  const shot = async n => { const img = await w.webContents.capturePage(); fs.writeFileSync(path.join(outdir, mode + '-' + n + '.png'), img.toPNG()); };
  try {
    if (mode === 'live') {
      await w.loadURL('https://tinovil.github.io/bethal/');
      await wait(5000);
      ok(await js(`!!document.querySelector('[data-a="signsend"]')`), 'the live site opens on the sign-in page');
      ok(await js(`navigator.serviceWorker.getRegistration().then(r=>!!r)`), 'the live site registers its service worker');
      ok(await js(`fetch('manifest.webmanifest').then(r=>r.json()).then(m=>m.name==='BETHAL')`), 'the home-screen manifest is there');
      await shot('live');
    } else if (mode === 'signin') {
      await w.loadURL('http://localhost:8765/');
      await wait(2500);
      ok(await js(`!!document.querySelector('[data-a="signsend"]')`), 'not signed in: the sign-in page shows');
      await shot('signin');
      await js(`document.querySelector('[data-in="auth.email"]').value='nobody-bethal-test@example.com';document.querySelector('[data-in="auth.email"]').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-a="signsend"]').click()`);
      await wait(4000);
      const err = await js(`(document.querySelector('.help.err')||{}).textContent||''`);
      ok(/no BETHAL login|Too many/.test(err), 'an unknown email is refused (sign-ups are off)', err);
      await shot('signin-refused');
      await js(`document.querySelector('[data-a="havelink"]').click()`); await wait(400);
      ok(await js(`!!document.querySelector('[data-in="auth.link"]') && /Paste your sign-in link/.test(document.body.textContent)`), '"I have a sign-in link already" opens the paste box without sending an email');
      await shot('signin-paste');
      await w.loadURL('http://localhost:8765/?token_hash=0000bethaltest&type=magiclink'); await wait(4000);
      ok(await js(`location.search===''`), 'a link opened in the app is taken out of the address bar');
      const e2 = await js(`(document.querySelector('.help.err')||{}).textContent||''`);
      ok(/expired|used already/.test(e2), 'a used or wrong link opened in the app says so, with the paste box', e2);
      await shot('signin-badlink');
      await w.loadURL('http://localhost:8765/?demo=1&me=jani&tab=ex'); await wait(2500);
      await js(`BETHAL.S.exwho='other';BETHAL.render()`); await wait(300);
      ok(await js(`!/Run 5 km/.test(document.body.textContent)`), 'Jani does not see Tino\'s private exercise plan');
      await js(`BETHAL.S.exwho='me';BETHAL.render()`); await wait(300);
      ok(await js(`/Pilates/.test(document.body.textContent)`), 'Jani sees her own plan');
      await w.loadURL('http://localhost:8765/?demo=1&me=tino&tab=ex'); await wait(2500);
      await js(`BETHAL.S.exwho='other';BETHAL.render()`); await wait(300);
      ok(await js(`/Pilates/.test(document.body.textContent)`), 'Tino sees Jani\'s shared plan');
      await w.loadURL('http://localhost:8765/?demo=1&me=tino&tab=shop'); await wait(2500);
      ok(await js(`BETHAL.S.tab==='shop' && !/tab=/.test(location.search)`), 'a link from a reminder opens the right page (tab=shop)');
      await w.loadURL('http://localhost:8765/?demo=1&me=tino&dinner=out'); await wait(2500);
      ok(await js(`/Answered Out/.test(document.body.textContent) && !/dinner=/.test(location.search)`), 'the dinner Out button on a reminder answers Out');
    } else {
      await w.loadURL('http://localhost:8765/?demo=1&me=tino');
      await js(`localStorage.clear()`); await w.reload(); await wait(2500);
      const B = 'window.BETHAL';
      ok(await js(`${B}.store.st.me==='tino'&&${B}.store.all().length>20`), 'demo data loaded, signed in as Tino');
      const tap = async (a, sel) => { const n = await js(`(()=>{const b=document.querySelector('${sel || `[data-a="${a}"]`}');if(!b)return 0;b.click();return 1})()`); await wait(150); return n; };
      const count = k => js(`${B}.store.all().filter(d=>d.kind==='${k}'&&!d.deleted).length`);
      const tabs = ['home', 'schedule', 'shop', 'meals', 'rules', 'info', 'ex', 'settings'];
      for (const t of tabs) { await js(`${B}.A.tab({v:'${t}'});${B}.render()`); await wait(250); ok(await js(`!!document.querySelector('.hero')`), 'page ' + t + ' shows'); await shot(t); }
      await js(`${B}.A.tab({v:'home'});${B}.render()`); await wait(100);
      await tap(null, '[data-a="din"][data-w="tino"][data-v="in"]');
      ok(await js(`${B}.store.get('dinner:'+new Date().toLocaleDateString('sv')+':tino')?.data.v==='in'`), 'Home: Tino taps In for dinner tonight');
      ok(await js(`/Together/.test(document.body.textContent)`), 'Home: both In shows Dinner together');
      const e0 = await count('entry');
      await tap('add'); await tap(null, '[data-a="fkind"][data-v="other"]');
      await js(`{const i=document.getElementById('fNote');i.value='Plumber at 14:30';i.dispatchEvent(new Event('input',{bubbles:true}))}`);
      await tap(null, '[data-a="frem"][data-v="time"]'); await tap('fsave');
      ok(await count('entry') === e0 + 1, 'Add: a new entry is saved');
      ok(await js(`${B}.store.all().some(d=>d.kind==='entry'&&d.data.note==='Plumber at 14:30'&&d.data.remind==='time')`), 'Add: note and reminder kept');
      await tap('add'); await tap(null, '[data-a="fkind"][data-v="away"]'); await tap('fsave');
      ok(await js(`${B}.store.all().some(d=>d.kind==='entry'&&d.data.kind==='away'&&d.data.to>d.data.from)`), 'Add: Away spans several days');
      await js(`${B}.A.tab({v:'schedule'});${B}.render()`);
      const maidDay = await js(`(()=>{for(let i=0;i<14;i++){const d=new Date();d.setDate(d.getDate()+i);const s=d.toLocaleDateString('sv');if(d.getDay()===2||d.getDay()===5)return s}})()`);
      await js(`${B}.A.sel({d:'${maidDay}'});${B}.render()`); await wait(200);
      await tap(null, '[data-a="skip"][data-id="e1"]');
      ok(await js(`${B}.store.get('e1').data.skip.includes('${maidDay}')`), 'Schedule: skip one date of the maid');
      await tap(null, '[data-a="unskip"][data-id="e1"]');
      ok(await js(`!${B}.store.get('e1').data.skip.includes('${maidDay}')`), 'Schedule: undo the skip');
      await js(`${B}.A.moveone({id:'e1',d:'${maidDay}'});${B}.A.fsave();${B}.render()`);
      ok(await js(`${B}.store.get('e1').data.skip.includes('${maidDay}')&&${B}.store.all().some(d=>d.kind==='entry'&&d.data.kind==='maid'&&d.data.rep==='none')`), 'Schedule: move one date of the maid');
      await js(`${B}.S.dayOpen=false;${B}.render()`);
      await js(`${B}.A.tab({v:'shop'});${B}.render()`);
      const i0 = await count('item');
      await js(`{const i=document.getElementById('shopIn');i.focus();i.value='Lemons 6';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}`); await wait(150);
      ok(await count('item') === i0 + 1 && await js(`${B}.store.all().some(d=>d.kind==='item'&&d.data.n==='Lemons'&&d.data.q==='6')`), 'Shopping: "Lemons 6" is added with its quantity');
      const lem = await js(`${B}.store.all().find(d=>d.kind==='item'&&d.data.n==='Lemons').id`);
      await tap(null, `[data-a="tick"][data-id="${lem}"]`);
      ok(await js(`${B}.store.get('${lem}').data.done`), 'Shopping: tick off');
      await tap('clear');
      ok(!(await js(`!!${B}.store.get('${lem}')`)), 'Shopping: Clear ticked removes it');
      await js(`${B}.A.tab({v:'meals'});${B}.render()`);
      const tday = await js(`new Date().toLocaleDateString('sv')`);
      await js(`${B}.A.mealpick({d:'${tday}'});${B}.A.nmnew();${B}.S.nm.name='Test lasagne';${B}.S.nm.t='Lasagne sheets';${B}.A.nmadd();${B}.S.nm.t='Mince';${B}.A.nmadd();${B}.A.nmsave();${B}.render()`);
      ok(await js(`${B}.store.all().some(d=>d.kind==='meal'&&d.data.name==='Test lasagne'&&d.data.ing.length===2)`), 'Meals: a new meal with two ingredients');
      ok(await js(`(()=>{const p=${B}.store.get('plan:${tday}:supper');return p&&${B}.store.get(p.data.meal).data.name==='Test lasagne'})()`), 'Meals: it is planned for today');
      await tap('week'); await tap('wadd');
      ok(await js(`${B}.store.all().some(d=>d.kind==='item'&&d.data.n==='Lasagne sheets'&&d.data.l==='food'&&d.data.for.length)`), 'Meals: Add the week puts ingredients under their meal');
      await js(`${B}.A.tab({v:'rules'});${B}.render()`);
      await js(`${B}.A.ruleadd({v:'rulegroup:kitchen'});${B}.S.ruleText='Test rule';${B}.A.rulesave();${B}.render()`);
      ok(await js(`${B}.store.all().some(d=>d.kind==='rule'&&d.data.t==='Test rule')`), 'Rules: add a rule');
      await tap('rulespage'); ok(await js(`/Test rule/.test(document.querySelector('.rpage').textContent)`), 'Rules: Show as a page'); await shot('rulespage'); await tap(null, '.pbar [data-a="close"]');
      await js(`${B}.A.tab({v:'info'});${B}.A.edit({v:'contact'});${B}.S.ed.name='Electrician';${B}.S.ed.phone='012 345 6789';${B}.A.edsave();${B}.render()`);
      ok(await js(`${B}.store.all().some(d=>d.kind==='contact'&&d.data.name==='Electrician'&&d.data.icon==='bolt')`), 'Info: add a contact');
      await js(`${B}.A.info({v:'notes'});${B}.render()`); ok(await js(`/Not for log-in details/.test(document.body.textContent)`), 'Info: the safety warning shows on Notes');
      await js(`${B}.A.tab({v:'ex'});${B}.A.edit({v:'exsession'});${B}.S.ed.t='Swim';${B}.S.ed.days=[1,3];${B}.A.edsave();${B}.render()`);
      ok(await js(`${B}.store.all().filter(d=>d.kind==='exsession'&&d.data.t==='Swim'&&d.owner==='tino'&&d.private).length===2`), 'Exercise: a private session on two days');
      await tap('exshare');
      ok(await js(`${B}.store.all().filter(d=>d.kind==='exsession'&&d.owner==='tino').every(d=>!d.private)&&${B}.store.get('explan:tino').data.shared`), 'Exercise: Shared makes the plan and its sessions visible');
      await js(`${B}.A.exwho({v:'other'});${B}.render()`); ok(await js(`/Jani shares this plan/.test(document.body.textContent)`), "Exercise: Jani's shared plan shows");
      await js(`${B}.A.tab({v:'settings'});${B}.render()`);
      await tap(null, '[data-a="set"][data-v="list"]');
      ok(await js(`${B}.store.get('profile:tino').data.list===true`), 'Settings: a reminder switch is saved');
      await tap(null, '[data-a="theme"][data-v="char"]');
      ok(await js(`document.documentElement.className==='th-char'`), 'Settings: Charcoal colours the app'); await shot('settings-char');
      await tap(null, '[data-a="theme"][data-v="earth"]'); await js(`${B}.A.tab({v:'home'});${B}.render()`); await wait(200); await shot('home-earth');
      await js(`${B}.A.tab({v:'settings'});${B}.render()`); await tap(null, '[data-a="theme"][data-v="peach"]');
      let taps = 0;
      for (const t of tabs) {
        await js(`${B}.A.tab({v:'${t}'});${B}.render()`);
        for (let round = 0; round < 2; round++) {
          const n = await js(`(()=>{let n=0;const seen=new Set();const skip=/signout|print|rulesshare|pushon|pushtest|cheer|howinst|entdel|eddel|ruledel|nmremove|clear/;
            for(let k=0;k<60;k++){const bs=[...document.querySelectorAll('#app [data-a]')].filter(b=>!b.disabled&&!skip.test(b.dataset.a)&&!seen.has(b.dataset.a+'|'+(b.dataset.v||'')+'|'+(b.dataset.id||'')+'|'+(b.dataset.d||'')));
              if(!bs.length)break;const b=bs[0];seen.add(b.dataset.a+'|'+(b.dataset.v||'')+'|'+(b.dataset.id||'')+'|'+(b.dataset.d||''));b.click();n++;
              if(window.BETHAL.S.sheet&&k%3===0){window.BETHAL.A.close();window.BETHAL.render();}}
            window.BETHAL.A.close();window.BETHAL.S.dayOpen=false;window.BETHAL.S.onb=null;window.BETHAL.render();return n})()`);
          taps += n;
        }
      }
      ok(taps > 100, 'tapped every button on every page (' + taps + ' taps)');
      await js(`${B}.A.tab({v:'home'});${B}.render()`); await wait(200); await shot('home-end');
    }
  } catch (e) { ok(false, 'test stopped: ' + e.message); }
  ok(errs.length === 0, 'no errors in the page', errs.slice(0, 5));
  log.push(fails ? 'FAIL ' + fails + ' failed' : 'PASS all ' + log.length + ' checks');
  fs.writeFileSync(path.join(outdir, 'result-' + mode + '.txt'), log.join('\n'));
  server.close(); app.quit();
});
