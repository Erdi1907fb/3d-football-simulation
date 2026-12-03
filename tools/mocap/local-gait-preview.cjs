'use strict';
// Serve a private gait comparison using the normal browser runtime on loopback.
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const stock = require('../../assets/mocap-gaits.js');

const root = path.resolve(__dirname, '../..');
const gaitNames = ['walk', 'run', 'sprint'];
const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
};

async function readOverlay(file) {
  const resolved = await fs.realpath(file);
  if (resolved.startsWith(root + path.sep)) throw Error('Keep the overlay outside the repository');
  const overlay = JSON.parse(await fs.readFile(resolved, 'utf8'));
  if (overlay.schema !== stock.schema || overlay.samples !== stock.samples) throw Error('Wrong gait schema');
  const gaits = {};
  for (const name of gaitNames) {
    const curves = overlay.gaits?.[name]?.curves;
    if (!curves) throw Error('Missing gait ' + name);
    const entries = Object.keys(stock.gaits[name].curves).map(key => {
      const values = curves[key];
      if (!Array.isArray(values) || values.length !== stock.samples || !values.every(Number.isFinite)) {
        throw Error('Invalid curve ' + name + '.' + key);
      }
      return [key, values];
    });
    gaits[name] = { ...stock.gaits[name], curves: Object.fromEntries(entries) };
  }
  return gaits;
}

function browserPath(relative) {
  const parts = relative.split('/');
  if (parts.some(part => !part || part.startsWith('.') || part.includes('\\'))) return false;
  return /^(?:assets|future)\//.test(relative) || /^[\w-]+\.html$/.test(relative);
}

async function start(file, port = 0) {
  const gaits = await readOverlay(file);
  const profiles = { lafan1: gaits, mixed: { run: gaits.run, sprint: gaits.sprint } };
  const overrides = Object.fromEntries(Object.entries(profiles).map(([name, profile]) => [
    name,
    Buffer.from('\nObject.assign(globalThis.Next90MocapGaits.gaits,' + JSON.stringify(profile) + ');\n'),
  ]));
  const server = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.headers.host !== '127.0.0.1:' + server.address().port) {
      res.writeHead(403).end();
      return;
    }
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      const parts = /^\/(stock|lafan1|mixed)\/(.*)$/.exec(decodeURIComponent(url.pathname));
      if (!parts) {
        if (url.pathname === '/') res.writeHead(302, { Location: '/mixed/index.html' }).end();
        else res.writeHead(404).end();
        return;
      }
      const rel = parts[2] || 'index.html';
      // Only browser-facing files are eligible, never private state or source archives.
      if (!browserPath(rel)) {
        res.writeHead(404).end();
        return;
      }
      const target = await fs.realpath(path.join(root, rel));
      if (!target.startsWith(root + path.sep) || !browserPath(path.relative(root, target))) {
        res.writeHead(404).end();
        return;
      }
      const data = await fs.readFile(target);
      res.setHeader('Content-Type', mime[path.extname(target)] || 'application/octet-stream');
      const override = overrides[parts[1]];
      if (override && rel === 'assets/mocap-gaits.js') {
        res.end(Buffer.concat([data, override]));
      } else {
        res.end(data);
      }
    } catch (error) {
      res.writeHead(error instanceof URIError || error.code === 'ENOENT' || error.code === 'EISDIR' ? 404 : 500).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return server;
}

if (require.main === module) {
  if (!process.argv[2]) {
    console.error('Usage: node tools/mocap/local-gait-preview.cjs /absolute/path/to/gaits.json [port]');
    process.exitCode = 1;
  } else {
    start(process.argv[2], Number(process.argv[3] || 0)).then(server => {
      const url = 'http://127.0.0.1:' + server.address().port;
      console.log('V288   ' + url + '/stock/index.html\nLaFAN1 ' + url + '/lafan1/index.html\nMixed  ' + url + '/mixed/index.html');
    }).catch(error => {
      console.error(error.message);
      process.exitCode = 1;
    });
  }
}
module.exports = { start, readOverlay };
