// Rendert de eerste weergave van een pagina vooraf, zodat de HTML al inhoud heeft.
// Gebruik: node prerender.js <sjabloon.html> <logica.js>  -> HTML op stdout
const fs = require('fs');
const path = require('path');
const { parseHTML } = require(process.env.LINKEDOM || 'linkedom');
const DCLite = require(path.join(__dirname, '..', 'public', 'js', 'dc-lite.js'));

const tpl = fs.readFileSync(process.argv[2], 'utf8');
const logic = fs.readFileSync(process.argv[3], 'utf8');
const { document } = parseHTML('<!doctype html><html><body><div id="t">' + tpl + '</div></body></html>');
const tree = DCLite.fromDom(document.getElementById('t'));
const Component = new Function('DCLogic', logic + '\n;return Component;')(DCLite.DCLogic);
process.stdout.write(DCLite.prerender(tree, Component));
