// Keeps supabase/functions/_shared/rules.js identical to js/rules.js (the reminder sender uses the same rules as the app).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const src = path.join(ROOT, 'js', 'rules.js'), dst = path.join(ROOT, 'supabase', 'functions', '_shared', 'rules.js');
fs.mkdirSync(path.dirname(dst), { recursive: true });
fs.copyFileSync(src, dst);
console.log('copied js/rules.js -> supabase/functions/_shared/rules.js');
