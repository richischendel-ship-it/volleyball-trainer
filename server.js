// Lokaler Server nur für diesen PC: node server.js
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const TYPEN = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', png: 'image/png' };
const ERLAUBT = new Set(['index.html', 'style.css', 'app.js', 'logik.js', 'uebungen.js', 'animationen.js', 'orga.js', 'drei_d.js', 'rollen.js', 'szenen3d.js', 'aufwaermen3d.js', 'verteilen3d.js', 'skelett.js', 'technik-angriff.js', 'technik-abwehr.js', 'sw.js', 'manifest.json', 'logo.png', 'icon-192.png', 'icon-512.png']);

createServer(async (req, res) => {
  const datei = new URL(req.url, 'http://x').pathname.slice(1) || 'index.html';
  if (!ERLAUBT.has(datei)) { res.writeHead(404).end('Nicht gefunden'); return; }
  res.writeHead(200, { 'Content-Type': TYPEN[datei.split('.').pop()], 'Cache-Control': 'no-store' });
  res.end(await readFile(new URL(datei, import.meta.url)));
}).listen(5210, '127.0.0.1', () => console.log('http://localhost:5210'));
