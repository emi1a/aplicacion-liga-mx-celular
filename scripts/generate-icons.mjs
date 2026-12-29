// Genera los PNG de la app a partir de assets/icon.svg (iPhone no acepta SVG como ícono).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const svg = readFileSync('assets/icon.svg', 'utf8');
// Sin esquinas redondeadas ni bordes transparentes: cada sistema aplica su propio recorte.
const fullBleed = svg.replace(/ rx="\d+"/, '');

const render = (source, size, file) =>
  writeFileSync(`client/public/${file}`, new Resvg(source, { fitTo: { mode: 'width', value: size } }).render().asPng());

mkdirSync('client/public', { recursive: true });
writeFileSync('client/public/icon.svg', svg);
render(svg, 192, 'icon-192.png');
render(svg, 512, 'icon-512.png');
render(fullBleed, 512, 'icon-maskable-512.png');
render(fullBleed, 180, 'apple-touch-icon.png');
