// Copies the agreed look from the mockup into the app: styles, icons and pictures.
// node tools/extract-mockup.js <mockup.html>
const fs=require('fs'),path=require('path');
const L=fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/);
const lines=(a,b)=>L.slice(a-1,b).join('\n');           // 1-based, inclusive
const must=(n,txt)=>{if(!L[n-1].includes(txt))throw new Error('line '+n+' is not "'+txt+'" but: '+L[n-1].slice(0,80));};
// --- styles: keep everything but the mockup toolbar, the device frames and the side-by-side view
must(26,'mockup toolbar');must(64,'app shell');must(426,'side by side');must(434,'.thpick');must(446,'prefers-reduced-motion');
let css=lines(10,25)+'\n'+lines(64,425)+'\n'+lines(434,446);
css='/* BETHAL styles. Copied from the agreed mockup (round 7) by tools/extract-mockup.js; the real-app layout is in layout.css. */\n'+css;
fs.writeFileSync('css/look.css',css+'\n');
// --- icons, pictures, hero
must(586,'icons (Tabler style)');must(706,'function hero(');must(708,'return `<div class="hero');
let js=lines(586,708);
js=js.replace("const themeOf=()=>TH_FORCE||S.theme[S.me];","let themeOf=()=>'peach';\nexport function setTheme(f){themeOf=f;}");
if(js.includes('S.'))throw new Error('scenes still use the mockup state S');
js='// BETHAL icons and drawn pictures. Copied from the agreed mockup (round 7) by tools/extract-mockup.js. Do not edit by hand.\n'+js+
 '\nexport {I,ic,SC,THEMES,scene,hero,themeOf};\n';
fs.writeFileSync('js/look.js',js);
console.log('css/look.css',css.length,'chars; js/look.js',js.length,'chars');
