// Сборка standalone.html из index.html + css/ + js/
// Запуск: node tools/build.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/, (_, p) => '<style>\n' + read(p) + '</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, p) => {
  const code = read(p);
  if (code.includes('</script')) throw new Error(p + ' содержит </script');
  return '<script>\n' + code + '</script>';
});
fs.writeFileSync(path.join(root, 'standalone.html'), html);
console.log('standalone.html собран, ' + Math.round(html.length / 1024) + ' КБ');
