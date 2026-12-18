// BETHAL icons and drawn pictures. Copied from the agreed mockup (round 7) by tools/extract-mockup.js. Do not edit by hand.
/* ================= icons (Tabler style) ================= */
const I={home:'M5 12l-2 0l9 -9l9 9l-2 0 M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7 M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6',
cal:'M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z M16 3v4 M8 3v4 M4 11h16',
cart:'M4 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M15 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M17 17h-11v-14h-2 M6 5l14 1l-1 7h-13',
meal:'M4 3h8l-1 9h-6z M7 18h2v3h-2z M20 3v12h-5c-.023 -3.681 .184 -7.406 5 -12z M20 15v6h-1v-3 M8 12l0 6',
more:'M5 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M19 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
book:'M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0 M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0 M3 6l0 13 M12 6l0 13 M21 6l0 13',
info:'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0 M12 9h.01 M11 12h1v4h1',
run:'M13 4m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M4 17l5 1l.75 -1.5 M15 21l0 -4l-4 -3l1 -6 M7 12l0 -3l5 -1l3 3l3 1',
set:'M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065z M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
plus:'M12 5l0 14 M5 12l14 0',
plane:'M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2 -7h-4l-2 2h-3l2 -4l-2 -4h3l2 2h4l-2 -7h3z',
sparkle:'M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm-7 12a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6z',
users:'M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2 M16 3.13a4 4 0 0 1 0 7.75 M21 21v-2a4 4 0 0 0 -3 -3.85',
clock:'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0 M12 7v5l3 3',
note:'M13 20l7 -7 M13 20v-6a1 1 0 0 1 1 -1h6v-7a2 2 0 0 0 -2 -2h-12a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7',
check:'M5 12l5 5l10 -10',x:'M18 6l-12 12 M6 6l12 12',cl:'M15 6l-6 6l6 6',cr:'M9 6l6 6l-6 6',
bell:'M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6 M9 17v1a3 3 0 0 0 6 0v-1',
lock:'M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6z M8 11v-4a4 4 0 1 1 8 0v4',
rep:'M4 12v-3a3 3 0 0 1 3 -3h13m-3 -3l3 3l-3 3 M20 12v3a3 3 0 0 1 -3 3h-13m3 3l-3 -3l3 -3',
wifi:'M12 18l.01 0 M9.172 15.172a4 4 0 0 1 5.656 0 M6.343 12.343a7.963 7.963 0 0 1 3.864 -2.14m4.163 .155a7.965 7.965 0 0 1 3.287 2 M3.515 9.515a12 12 0 0 1 3.544 -2.455m3.101 -.92a12 12 0 0 1 10.325 3.374 M3 3l18 18',
share:'M8 9h-1a2 2 0 0 0 -2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-8a2 2 0 0 0 -2 -2h-1 M12 14v-11 M9 6l3 -3l3 3',
edit:'M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4 M13.5 6.5l4 4',
heart:'M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572',
phone:'M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2',
msg:'M8 9h8 M8 13h6 M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-5l-5 3v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12z',
tool:'M7 10h3v-3l-3.5 -3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1 -3 3l-6 -6a6 6 0 0 1 -8 -8l3.5 3.5',
bolt:'M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11',
leaf:'M5 21c.5 -4.5 2.5 -8 7 -10 M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3z',
shield:'M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3',
box:'M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5 M12 12l8 -4.5 M12 12l0 9 M12 12l-8 -4.5'};
const ic=(n,s=20,fill)=>`<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="${fill?0:1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${I[n]}"/></svg>`;

/* ================= drawn scenes (after Tino's picture) ================= */
const SC={
 home:{sky:['#F5C3A3','#FBE9DA'],sun:[200,120,48,'#FDF2E4'],far:'#E2A386',near:'#C7775B',round:['#8E9A5B','#C98B5A','#A9A866','#7F8F52'],pines:'#5B7150',hill:'#7C8E55',birds:'#6A4A3C'},
 schedule:{sky:['#D8E8E1','#F5EDE2'],far:'#A3B8B8',near:'#7E9C9A',lake:'#BCD7D0',pines:'#3E6352',round:['#6F8F6A','#8AA37A'],hill:'#57765D',birds:'#4D6158'},
 shop:{sky:['#F4D2BC','#FBEEE2'],sun:[300,92,24,'#FCE8D6'],far:'#D8A18A',near:'#B98069',lake:'#C5DCD5',pines:'#3E5F4B',round:['#93A266','#C9674A','#7E9456','#D58B5C'],hill:'#6C8957',birds:'#6A4A3C'},
 meals:{sky:['#EC9873','#F7CDAE'],sun:[205,122,42,'#FBE1C6'],far:'#D67D5D',near:'#B45D44',round:['#C9583E','#D9895A','#A9472F','#C9583E'],pines:'#7A3B2C',hill:'#8C4932',birds:'#5A2E22',flower:'#F2C9A0'},
 rules:{sky:['#DFEBE4','#F4EDE3'],sun:[262,78,26,'#F5F2EA'],far:'#A8C3BD',near:'#85A9A2',lake:'#CDE1DB',pines:'#4B7363',round:['#7FA58E','#93B39C'],hill:'#6C937E',birds:'#C24F37'},
 info:{sky:['#E8E4D8','#F7F0E6'],sun:[110,86,22,'#FBF6EC'],far:'#B9B49E',near:'#97957C',lake:'#CFDDD5',pines:'#56664A',round:['#9AA36C','#C08A5A'],hill:'#7A8559',birds:'#5A5040'},
 ex:{sky:['#F6D2BA','#FBECE0'],sun:[110,80,20,'#FDF1E6'],far:'#D9A487',peak:'#B4663F',near:'#C08466',pines:'#2F4A3C',round:['#C9674A','#8E9A5B'],hill:'#5B6E46',birds:'#6A4A3C'},
 settings:{sky:['#E9DDE6','#F7EFE8'],sun:[300,84,22,'#FBF4F0'],far:'#C3AFBE',near:'#A08DA0',pines:'#4F5A55',round:['#8E9A7B','#B48C8C'],hill:'#6E7B63',birds:'#5A4A55'}
};
const pine=(x,b,h,c)=>`<path d="M${x} ${b-h}L${x+h*.27} ${b-h*.46}L${x+h*.12} ${b-h*.46}L${x+h*.34} ${b}L${x-h*.34} ${b}L${x-h*.12} ${b-h*.46}L${x-h*.27} ${b-h*.46}Z" fill="${c}"/>`;
const tree=(x,b,r,c)=>`<rect x="${x-1.6}" y="${b-r*1.1}" width="3.2" height="${r*1.1}" fill="#5A4636"/><circle cx="${x}" cy="${b-r*1.55}" r="${r}" fill="${c}"/><circle cx="${x-r*.62}" cy="${b-r*1.15}" r="${r*.72}" fill="${c}"/><circle cx="${x+r*.62}" cy="${b-r*1.1}" r="${r*.78}" fill="${c}"/>`;
let gid=0;
const THEMES={peach:{name:'Peach',dots:['#F5C3A3','#B04F35','#7C8E55','#FBF4EA']},char:{name:'Charcoal',dots:['#D6D4D1','#2E2E2D','#85827E','#F2F1EF']},earth:{name:'Earthy',dots:['#E7DCC2','#4E6135','#8C6A43','#F4F0E6']}};
let TH_FORCE=null;
let themeOf=()=>'peach';
export function setTheme(f){themeOf=f;}
/* Each vibe has its own pictures (round 7). Rule for all three: the text sits in the top part of the
   picture, so above y≈105 there is only sky, with the sun, clouds and birds kept to the edges. */
const VIBE={char:{sky:['#D9D7D4','#F2F0EC']},earth:{sky:['#E9DEC4','#F7F1E3']}};
const SUNP={home:[346,-24,30],schedule:[356,-44,20],shop:[352,-30,22],meals:[342,-14,34],rules:[356,-40,22],info:[350,-30,24],ex:[358,-46,18],settings:[352,-34,22]};
function pal(k,th){return VIBE[th]?{sky:VIBE[th].sky}:SC[k];}
const cloud=(x,y,w,o)=>`<g fill="#fff" opacity="${o||.55}"><rect x="${x}" y="${y}" width="${w}" height="${w*.22}" rx="${w*.11}"/><circle cx="${x+w*.38}" cy="${y}" r="${w*.17}"/><circle cx="${x+w*.62}" cy="${y+w*.02}" r="${w*.12}"/></g>`;
const birdsE=c=>`<g fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"><path d="M10 6q4-4 8 0q4-4 8 0"/><path d="M28 -8q3-3 6 0q3-3 6 0"/><path d="M370 40q3-3 6 0q3-3 6 0"/></g>`;
const sunAt=(k,col)=>{const p=SUNP[k]||SUNP.home;return `<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]+14}" fill="${col}" opacity=".35"/><circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="${col}"/>`;};
/* a soft light band behind the words, over the sky only */
const scrim=(id,col)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset=".55" stop-color="${col}" stop-opacity=".45"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><rect x="0" y="-100" width="400" height="215" fill="url(#${id})"/>`;
function scene(k,th){th=th||themeOf();const c=pal(k,th),id='sky'+(gid++);
 let s=`<svg class="sc" viewBox="0 -100 400 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset="1" stop-color="${c.sky[1]}"/></linearGradient></defs><rect x="0" y="-100" width="400" height="320" fill="url(#${id})"/>`;
 if(th==='char') return s+sceneChar(k)+'</svg>';
 if(th==='earth') return s+sceneEarth(k)+'</svg>';
 if(c.sun) s+=sunAt(k,c.sun[3]);
 s+=cloud(4,-60,62)+cloud(330,30,52)+scrim('sr'+id,c.sky[1]);
 s+=birdsE(c.birds);
 s+=`<path d="M0 126L50 110L95 124L150 108L205 126L255 112L310 124L360 100L400 96L400 220L0 220Z" fill="${c.far}"/>`;
 if(c.peak) s+=`<path d="M222 220L292 104L310 130L322 120L390 220Z" fill="${c.peak}"/><path d="M292 104L303 126L295 123L287 134L281 122Z" fill="#F0C9AE" opacity=".8"/>`;
 s+=`<path d="M0 168L60 134L118 160L178 126L240 162L300 140L360 158L400 142L400 220L0 220Z" fill="${c.near}"/>`;
 if(c.lake) s+=`<rect x="0" y="162" width="400" height="34" fill="${c.lake}"/><path d="M40 172h60M150 180h90M280 170h70M96 188h44" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>`;
 [[16,198,46],[38,203,60],[60,199,40],[318,201,52],[340,205,66],[362,200,46],[386,204,58]].forEach(p=>s+=pine(p[0],p[1],p[2],c.pines));
 const R=c.round;[[98,206,15],[136,209,19],[262,208,17],[292,211,14]].forEach((t,i)=>s+=tree(t[0],t[1],t[2],R[i%R.length]));
 if(k==='home') s+=`<g><rect x="186" y="170" width="40" height="30" fill="#FBF1E4"/><path d="M180 172L206 150L232 172Z" fill="#A9472F"/><rect x="218" y="152" width="6" height="12" fill="#7A3B2C"/><rect x="201" y="183" width="10" height="17" rx="5" fill="#7A3B2C"/><rect x="190" y="178" width="8" height="8" fill="#F2C9A0"/><rect x="214" y="178" width="8" height="8" fill="#F2C9A0"/><path d="M221 148c-3-4 3-6 0-10" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/></g>`;
 s+=`<path d="M0 200Q70 182 140 198T280 196T400 194L400 220L0 220Z" fill="${c.hill}"/>`;
 s+=`<g fill="${c.flower||'#E58A68'}"><circle cx="170" cy="208" r="2.2"/><circle cx="178" cy="211" r="1.7"/><circle cx="226" cy="207" r="2.2"/><circle cx="232" cy="211" r="1.6"/></g>`;
 return s+'</svg>';}
/* Charcoal: misty grey ridges, modern shapes, small muted pops (sage, dusty rose, ochre, warm light) */
const cyp=(x,b,h,c)=>`<ellipse cx="${x}" cy="${b-h/2}" rx="${h*.17}" ry="${h/2}" fill="${c}"/>`;
const lamp=(x,b)=>`<rect x="${x-1}" y="${b-34}" width="2" height="34" fill="#3A3A38"/><circle cx="${x}" cy="${b-36}" r="4" fill="#E5C99A"/><circle cx="${x}" cy="${b-36}" r="10" fill="#E5C99A" opacity=".25"/>`;
function sceneChar(k){const SG='#8FA39A',RS='#C4A1A0',OC='#C9B37E',WM='#E5C99A',CH='#3A3A38',id='cs'+(gid++);
 let s=sunAt(k,'#EBD9CC')+cloud(0,-50,60,.6)+cloud(334,20,50,.6)+scrim(id,'#F2F0EC')+birdsE('#5E5B58');
 s+=`<path d="M0 132L40 118L86 128L130 108L178 124L226 110L270 126L318 106L360 116L400 104L400 220L0 220Z" fill="#C6C3BF"/>`;
 if(k==='ex') s+=`<path d="M200 220L282 106L364 220Z" fill="#8C8985"/><path d="M282 106L294 124L284 121L276 130L270 122Z" fill="#E9E7E4"/><path d="M226 200L262 184L240 170L274 156L258 142L282 124" fill="none" stroke="#F2F0EC" stroke-width="2" stroke-dasharray="4 4"/><rect x="281" y="110" width="1.6" height="14" fill="${CH}"/><path d="M282.6 110l10 3.5l-10 3.5Z" fill="${RS}"/>`;
 s+=`<path d="M0 156L54 134L104 150L160 130L214 152L262 136L320 150L372 132L400 140V220H0Z" fill="#A3A09C"/><rect x="0" y="150" width="400" height="12" fill="#fff" opacity=".28"/>`;
 const lake=['schedule','rules'].includes(k);
 if(lake) s+=`<rect x="0" y="168" width="400" height="28" fill="#C3CDD0"/><path d="M30 178h50M140 186h70M262 176h60M96 192h30" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>`;
 if(k==='home'||k==='info') s+=`<rect x="146" y="170" width="26" height="28" fill="#55534F"/><rect x="166" y="156" width="80" height="42" fill="${CH}"/><rect x="158" y="150" width="96" height="7" fill="#2A2A29"/><rect x="174" y="164" width="34" height="24" fill="${WM}"/><path d="M191 164v24M174 176h34" stroke="${CH}" stroke-width="1.4"/><rect x="218" y="166" width="12" height="32" fill="${RS}"/><rect x="236" y="166" width="6" height="12" fill="${WM}" opacity=".8"/>`;
 if(k==='schedule') s+=`<path d="M232 176h92" stroke="#6B5A4A" stroke-width="4"/>${[240,262,284,306].map(x=>`<rect x="${x}" y="176" width="2.4" height="14" fill="#6B5A4A"/>`).join('')}<path d="M150 184h44l-6 8h-32Z" fill="#6F8C8F"/><rect x="170" y="170" width="1.6" height="14" fill="${CH}"/><path d="M171.6 171l10 10h-10Z" fill="#F2F0EC"/>`;
 if(k==='rules') s+=`<path d="M176 168L206 136L236 168Z" fill="${CH}"/><rect x="200" y="152" width="12" height="16" fill="${WM}"/>`;
 if(k==='shop') s+=[[112,24,30,'#4A4947'],[138,20,44,'#6F8C8F'],[160,30,26,CH],[192,22,50,'#55534F'],[216,28,34,RS],[246,18,28,CH],[266,26,40,'#4A4947']].map(([x,w,h,f])=>`<rect x="${x}" y="${196-h}" width="${w}" height="${h}" fill="${f}"/>`+(h>28?`<rect x="${x+5}" y="${200-h}" width="5" height="5" fill="${WM}"/><rect x="${x+w-10}" y="${206-h}" width="5" height="5" fill="${WM}" opacity=".8"/>`:'')).join('');
 if(k==='meals') s+=`<path d="M168 196V164L208 142L248 164V196Z" fill="#DDE3DE" opacity=".92"/><path d="M168 164L208 142L248 164M188 153V196M208 142V196M228 153V196M168 178H248" stroke="#55534F" stroke-width="1.3" fill="none"/>${[176,184,198,216,236,242].map((x,i)=>`<circle cx="${x}" cy="${190-(i%2)*4}" r="4" fill="${i%3?SG:OC}"/>`).join('')}`;
 if(k==='settings') s+=lamp(150,196)+lamp(206,196)+lamp(262,196)+`<rect x="186" y="186" width="40" height="4" rx="2" fill="#6B5A4A"/><rect x="190" y="190" width="2" height="6" fill="#6B5A4A"/><rect x="220" y="190" width="2" height="6" fill="#6B5A4A"/>`;
 if(k==='info') s+=lamp(282,196);
 [[22,198,58,CH],[44,200,44,SG],[62,198,34,'#55534F'],[330,198,50,RS],[350,200,64,CH],[372,198,40,OC],[392,200,52,'#55534F']].forEach(p=>s+=cyp(...p));
 if(k!=='shop'&&k!=='meals') s+=cyp(110,200,30,SG)+cyp(296,200,26,OC);
 s+=`<path d="M0 196Q100 186 200 194T400 190V220H0Z" fill="#5C5A57"/><g fill="${RS}"><circle cx="150" cy="206" r="2"/><circle cx="158" cy="209" r="1.6"/><circle cx="248" cy="205" r="2"/></g><g fill="${OC}"><circle cx="252" cy="209" r="1.6"/><circle cx="96" cy="208" r="1.8"/></g>`;
 return s;}
/* Earthy: a Highveld farm, fields, bluegums, windpump, hay, farm buildings */
const wpump=(x,b,col)=>`<g stroke="${col}" fill="none" stroke-width="1.6"><path d="M${x-9} ${b}L${x} ${b-58}L${x+9} ${b}M${x-6.5} ${b-18}H${x+6.5}M${x-3.5} ${b-38}H${x+3.5}"/><circle cx="${x}" cy="${b-62}" r="11" stroke-width="1.3"/>${[0,30,60,90,120,150].map(a=>{const r=a*Math.PI/180,dx=11*Math.cos(r),dy=11*Math.sin(r);return `<path d="M${x-dx} ${b-62-dy}L${x+dx} ${b-62+dy}" stroke-width="1"/>`;}).join('')}<path d="M${x} ${b-62}H${x+18}"/></g><path d="M${x+14} ${b-67}h8v10h-8Z" fill="${col}"/>`;
const bale=(x,b,r)=>`<circle cx="${x}" cy="${b-r}" r="${r}" fill="#D2B26A"/><circle cx="${x}" cy="${b-r}" r="${r*.55}" fill="none" stroke="#B8954A" stroke-width="1.4"/><circle cx="${x}" cy="${b-r}" r="${r*.2}" fill="#B8954A"/>`;
function sceneEarth(k){const id='es'+(gid++),BR='#7A5A38',GR='#5F7444';
 let s=sunAt(k,'#F8E5B8')+cloud(0,-46,64)+cloud(332,26,52)+scrim(id,'#F7F1E3')+birdsE('#5A4630');
 s+=`<path d="M0 124Q50 110 110 120T230 114T340 118T400 108V220H0Z" fill="#B9A783"/>`;
 [[20,132,13,'#6E8152'],[40,134,16,GR],[352,130,15,GR],[376,132,12,'#6E8152']].forEach(t=>s+=tree(t[0],t[1],t[2],t[3]));
 s+=`<path d="M0 150Q100 132 200 146T400 140V220H0Z" fill="#A58E5E"/>`+[0,1,2,3].map(i=>`<path d="M0 ${156+i*7}Q100 ${139+i*7} 200 ${153+i*7}T400 ${147+i*7}" fill="none" stroke="#8C7648" stroke-width="1.4" opacity=".55"/>`).join('');
 s+=`<path d="M0 176Q120 162 220 174T400 170V220H0Z" fill="#76884B"/>`;
 if(k==='schedule'||k==='ex') s+=`<path d="M150 220Q196 192 200 146L206 146Q214 192 262 220Z" fill="#D8C397"/><path d="M203 150Q204 190 206 220" stroke="#C4AC7C" stroke-width="1.2" stroke-dasharray="3 5" fill="none"/>`;
 if(k==='home') s+=`<rect x="168" y="164" width="72" height="32" fill="#F4EBDA"/><path d="M160 166L204 142L248 166Z" fill="#8C5A33"/><path d="M162 166h84" stroke="#6E4527" stroke-width="2"/>${[170,182,194,206,218,230,240].map(x=>`<path d="M${x} 166L${x+4} 152" stroke="#A06A3E" stroke-width=".8"/>`).join('')}<path d="M164 176h80v3h-80Z" fill="#6E4527"/>${[168,186,222,240].map(x=>`<rect x="${x-1}" y="179" width="2" height="17" fill="#6E4527"/>`).join('')}<rect x="198" y="182" width="12" height="14" fill="#6B4A2E"/><rect x="176" y="184" width="10" height="8" fill="#E8CF95"/><rect x="222" y="184" width="10" height="8" fill="#E8CF95"/><rect x="230" y="146" width="6" height="12" fill="#6E4527"/>`+wpump(300,196,'#4A3A28');
 if(k==='schedule') s+=wpump(110,196,'#4A3A28');
 if(k==='info') s+=wpump(186,196,'#4A3A28')+`<rect x="214" y="168" width="34" height="28" rx="3" fill="#A3A69E"/><path d="M214 174h34M214 182h34M214 190h34" stroke="#8A8D86" stroke-width="1.2"/><ellipse cx="231" cy="168" rx="17" ry="3.5" fill="#8A8D86"/>`;
 if(k==='rules') s+=`<path d="M170 196V166L206 146L242 166V196Z" fill="#8C4A32"/><path d="M164 168L206 144L248 168" stroke="#5E3122" stroke-width="4" fill="none"/><rect x="194" y="174" width="24" height="22" fill="#F4EBDA"/><path d="M194 174L218 196M218 174L194 196" stroke="#8C4A32" stroke-width="2"/><circle cx="206" cy="160" r="4" fill="#F4EBDA"/>`;
 if(k==='shop') s+=`<rect x="176" y="170" width="52" height="26" fill="#C9A66B"/><path d="M170 172h64l-6-12h-52Z" fill="#F4EBDA"/>${[0,1,2,3].map(i=>`<path d="M${176+i*13} 160l-2 12h7l2-12Z" fill="#B5683E"/>`).join('')}<rect x="182" y="178" width="40" height="5" fill="#6E4527"/>${[188,198,208,216].map((x,i)=>`<circle cx="${x}" cy="176" r="3" fill="${['#C46A3A','#E2B04A','#6E8447','#C46A3A'][i]}"/>`).join('')}`+bale(260,198,12)+bale(284,198,10)+bale(128,198,11);
 if(k==='meals') s+=[0,1,2,3].map(i=>[0,1,2,3,4,5,6,7,8].map(j=>`<circle cx="${132+j*16+i*4}" cy="${182+i*6}" r="${2.6-i*.2}" fill="${(i+j)%3===0?'#C46A3A':'#4E6135'}"/>`).join('')).join('')+tree(286,196,16,'#5F7444')+`<g fill="#E2913A"><circle cx="280" cy="166" r="2.4"/><circle cx="292" cy="170" r="2.4"/><circle cx="286" cy="160" r="2.2"/></g>`;
 if(k==='settings') s+=bale(170,198,13)+bale(198,198,11)+bale(224,198,12)+tree(276,196,15,GR);
 if(k==='ex') s+=tree(120,196,14,GR)+tree(296,196,13,'#6E8152');
 s+=`<path d="M0 202Q90 192 180 200T400 198V220H0Z" fill="#56693A"/>`;
 s+=`<g stroke="${BR}" stroke-width="1.2"><path d="M0 205H130M270 203H400" opacity=".7"/>${[10,40,70,100,128,272,300,330,360,390].map(x=>`<path d="M${x} 199V211"/>`).join('')}</g>`;
 s+=`<g fill="#E2B04A"><circle cx="150" cy="210" r="2"/><circle cx="158" cy="213" r="1.6"/><circle cx="244" cy="209" r="2"/></g>`;
 return s;}
function hero(k,kick,title,sub,pill,small){
 const c=pal(k,themeOf());
 return `<div class="hero ${small?'small':''}" style="--sky:${c.sky[0]};--sky2:${c.sky[1]}">${scene(k)}<div class="ht"><div class="kick">${kick}</div><div class="htitle">${title}</div>${sub?`<div class="hsub">${sub}</div>`:''}</div>${pill||''}</div>`;}
export {I,ic,SC,THEMES,scene,hero,themeOf};
