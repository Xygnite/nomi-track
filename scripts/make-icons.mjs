// Renders Nomi icons for every theme into public/icons from the palettes in app/globals.css.
// Run after changing a palette: node scripts/make-icons.mjs
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const css = readFileSync('app/globals.css', 'utf8');
const ink = '#3d3340';

const nomi = (c) => `
  <path d="M60 22 q-2 -12 10 -16 q2 12 -10 16z" fill="${c['mascot-leaf']}"/>
  <ellipse cx="60" cy="66" rx="44" ry="40" fill="${c['mascot-body']}"/>
  <ellipse cx="34" cy="64" rx="7" ry="4.5" opacity=".6" fill="${c['mascot-cheek']}"/>
  <ellipse cx="86" cy="64" rx="7" ry="4.5" opacity=".6" fill="${c['mascot-cheek']}"/>
  <circle cx="44" cy="52" r="5" fill="${ink}"/>
  <circle cx="76" cy="52" r="5" fill="${ink}"/>
  <circle cx="46" cy="50" r="1.6" fill="#fff"/>
  <circle cx="78" cy="50" r="1.6" fill="#fff"/>
  <path d="M52 64 q8 8 16 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;

mkdirSync('public/icons', { recursive: true });
for (const [, id, body] of css.matchAll(/\[data-theme='(\w+)'\]\s*\{([^}]*--mascot-body[^}]*)\}/g)) {
  const c = Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{3,8})/gi)].map((m) => [m[1], m[2]]));
  for (const k of ['bg', 'mascot-body', 'mascot-cheek', 'mascot-leaf']) if (!c[k]) throw new Error(`${id}: --${k} not found`);
  // Favicon: Nomi alone. Home-screen tile: Nomi on the theme background, padded (iOS rounds the corners).
  writeFileSync(`public/icons/${id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${nomi(c)}\n</svg>\n`);
  const tile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -18 148 148"><rect x="-14" y="-18" width="148" height="148" fill="${c.bg}"/>${nomi(c)}</svg>`;
  for (const s of [180, 192, 512]) await sharp(Buffer.from(tile), { density: 400 }).resize(s, s).png().toFile(`public/icons/${id}-${s}.png`);
  console.log(id);
}
