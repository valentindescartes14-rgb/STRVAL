'use strict';

const fs = require('fs');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('style.css', 'utf8');
const js = fs.readFileSync('game.js', 'utf8');

if (js.includes('</script>') || css.includes('</style>')) {
  throw new Error('Contenu unsafe a inliner');
}

let out = html.replace(
  '<link rel="stylesheet" href="style.css">',
  '<style>\n' + css + '\n</style>'
);
out = out.replace(
  '<script src="game.js"></script>',
  '<script>\n' + js + '\n</script>'
);

if (out.includes('href="style.css"') || out.includes('src="game.js"')) {
  throw new Error('Remplacement echoue');
}

fs.writeFileSync('strval.html', out);
console.log('strval.html genere (' + out.length + ' octets)');
