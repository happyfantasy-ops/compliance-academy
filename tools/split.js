// Одноразово: разнести standalone.html на css/ и js/ (структура из README)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const h = fs.readFileSync(path.join(root, 'standalone.html'), 'utf8');
const css = h.match(/<style>([\s\S]*?)<\/style>/)[1];
const scripts = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const names = ['data-levels', 'data-foundation', 'data-specialist', 'data-senior', 'data-expert', 'data-jur-1', 'data-jur-2', 'data-cases-1', 'data-cases-2', 'app'];
if (scripts.length !== names.length) throw new Error('scripts: ' + scripts.length);
fs.mkdirSync(path.join(root, 'css'), { recursive: true });
fs.mkdirSync(path.join(root, 'js'), { recursive: true });
fs.writeFileSync(path.join(root, 'css', 'styles.css'), css.replace(/^\n/, ''));
scripts.forEach((s, i) => fs.writeFileSync(path.join(root, 'js', names[i] + '.js'), s.replace(/^\n/, '')));
console.log('ok');
