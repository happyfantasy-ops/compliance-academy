// Сборка standalone.html из index.html + css/ + js/
// Запуск: node tools/build.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
require('./check.js'); // при ошибках в данных курса сборка останавливается
const read = (p) => fs.readFileSync(path.join(root, p.replace(/\?v=.*$/, '')), 'utf8');
// Версия = хеш стилей и скриптов. Проставляется в index.html (?v=… у файлов и APP_VERSION)
// и в version.json, чтобы браузер не показывал старую версию сайта из кэша.
let html = read('index.html');
const assets = [...html.matchAll(/(?:href|src)="((?:css|js)\/[^"?]+)(?:\?v=[^"]*)?"/g)].map((m) => m[1]);
const ver = require('crypto').createHash('sha1').update(assets.map(read).join('\n')).digest('hex').slice(0, 10);
html = html.replace(/((?:href|src)="(?:css|js)\/[^"?]+)(?:\?v=[^"]*)?"/g, '$1?v=' + ver + '"')
  .replace(/window\.APP_VERSION = "[^"]*";/, 'window.APP_VERSION = "' + ver + '";');
fs.writeFileSync(path.join(root, 'index.html'), html);
fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ v: ver }) + '\n');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/, (_, p) => '<style>\n' + read(p) + '</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, p) => {
  const code = read(p);
  if (code.includes('</script')) throw new Error(p + ' содержит </script');
  return '<script>\n' + code + '</script>';
});
fs.writeFileSync(path.join(root, 'standalone.html'), html);
console.log('версия ' + ver + '; standalone.html собран, ' + Math.round(html.length / 1024) + ' КБ');
