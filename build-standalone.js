'use strict';

const fs = require('fs');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('style.css', 'utf8');
const js = fs.readFileSync('game.js', 'utf8');
const graphismes = fs.readFileSync('graphismes.js', 'utf8');

for (const [name, content, tag] of [
  ['game.js', js, '</script>'],
  ['graphismes.js', graphismes, '</script>'],
  ['style.css', css, '</style>'],
]) {
  if (content.includes(tag)) throw new Error('Contenu unsafe a inliner : ' + name);
}

let out = html.replace(
  '<link rel="stylesheet" href="style.css">',
  '<style>\n' + css + '\n</style>'
);
out = out.replace(
  '<script src="game.js"></script>\n<script src="graphismes.js"></script>',
  '<script>\n' + js + '\n</script>\n<script>\n' + graphismes + '\n</script>'
);

if (out.includes('href="style.css"') || out.includes('src="game.js"') || out.includes('src="graphismes.js"')) {
  throw new Error('Remplacement echoue');
}

fs.writeFileSync('strval.html', out);
console.log('strval.html genere (' + out.length + ' octets)');
