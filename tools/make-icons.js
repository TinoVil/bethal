// Draws the BETHAL icons and saves them as PNG. Run with Electron:
// electron tools/make-icons.js <icon-512.png|icon-192.png|apple-touch-icon.png|icon-maskable-512.png|badge-96.png>  (one per run)
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'icons');
const icon = (size, pad, badge) => `<!doctype html><html><head><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&display=swap" rel="stylesheet">
<style>html,body{margin:0;background:transparent;overflow:hidden}svg{display:block}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
${badge ? '' : `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5C3A3"/><stop offset="1" stop-color="#FBE9DA"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#g)"/>
<circle cx="392" cy="${150 + pad}" r="${46 - pad * .2}" fill="#FDF2E4"/>
<path d="M0 ${380 + pad * .3}L90 ${330 + pad * .3}L170 ${366 + pad * .3}L262 ${318 + pad * .3}L350 ${362 + pad * .3}L430 ${334 + pad * .3}L512 ${352 + pad * .3}V512H0Z" fill="#E2A386"/>
<path d="M0 ${430 + pad * .2}Q128 ${396 + pad * .2} 256 ${424 + pad * .2}T512 ${414 + pad * .2}V512H0Z" fill="#7C8E55"/>`}
<text x="256" y="${badge ? 372 : 318 + pad * .1}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="600" font-size="${badge ? 380 : 300 - pad * 1.6}" fill="${badge ? '#fff' : '#B04F35'}">B</text>
</svg></body></html>`;
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [['icon-512.png', 512, 0], ['icon-192.png', 192, 0], ['apple-touch-icon.png', 180, 0], ['icon-maskable-512.png', 512, 40], ['badge-96.png', 96, 0, true]];
  const want = process.argv[process.argv.length - 1];
  for (const [name, size, pad, badge] of jobs.filter(j => j[0] === want)) {
    const w = new BrowserWindow({ show: false, width: size, height: size, useContentSize: true, transparent: !!badge, frame: false, webPreferences: { offscreen: true } });
    await w.loadURL('data:text/html;base64,' + Buffer.from(icon(size, pad, badge)).toString('base64'));
    await w.webContents.executeJavaScript('document.fonts.ready.then(()=>new Promise(r=>setTimeout(r,300)))');
    const img = await w.webContents.capturePage({ x: 0, y: 0, width: size, height: size });
    fs.writeFileSync(path.join(OUT, name), img.resize({ width: size, height: size }).toPNG());
    w.destroy();
  }
    app.quit();
});
