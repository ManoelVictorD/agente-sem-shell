/**
 * visual-check.mjs — gate visual (A84/A85/A94): regressão visual com
 * baselines versionadas nos 3 viewports (desktop 1440×900, tablet
 * 768×1024, mobile 390×844), axe-core sem violação critical/serious,
 * zero overflow horizontal e console silencioso — servindo o build
 * (dist/) localmente com contenção de caminho (resolve + dentro de
 * dist/, fora = 404) e leitura por descritor (openSync/fstatSync).
 *
 * Uso:
 *   node scripts/visual-check.mjs                     # confere baselines
 *   node scripts/visual-check.mjs --atualizar-baselines
 *   node scripts/visual-check.mjs --so-axe
 * Atualizar baseline exige revisão visual registrada
 * (docs/AUDITORIA-ESPECIALIZADA.md).
 */
import { chromium } from 'playwright-core';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { createServer } from 'node:http';
import { closeSync, existsSync, fstatSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(raiz, 'dist');
const baselines = join(raiz, 'tests', 'visual', 'baselines');
const atualizar = process.argv.includes('--atualizar-baselines');
const soAxe = process.argv.includes('--so-axe');
const VIEWPORTS = [
  { nome: 'desktop-1440x900', width: 1440, height: 900 },
  { nome: 'tablet-768x1024', width: 768, height: 1024 },
  { nome: 'mobile-390x844', width: 390, height: 844 },
];
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };

function servir() {
  const servidor = createServer((req, res) => {
    let caminho;
    try {
      caminho = decodeURIComponent((req.url ?? '/').split('?')[0]);
    } catch {
      res.writeHead(404); res.end('não encontrado'); return;
    }
    const distRaiz = resolve(dist);
    const relLimpo = caminho === '/' ? '/index.html' : (caminho.startsWith('/') ? caminho : `/${caminho}`);
    const arquivo = resolve(distRaiz, `.${relLimpo}`);
    if (!arquivo.startsWith(distRaiz + sep)) {
      res.writeHead(404); res.end('não encontrado'); return;
    }
    let fd;
    try {
      fd = openSync(arquivo, 'r');
      if (!fstatSync(fd).isFile()) throw new Error('não é arquivo');
      const corpo = readFileSync(fd);
      res.writeHead(200, { 'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream' });
      res.end(corpo);
    } catch {
      res.writeHead(404); res.end('não encontrado');
    } finally {
      if (fd !== undefined) closeSync(fd);
    }
  });
  return new Promise((resolvePromise) => servidor.listen(0, '127.0.0.1', () => resolvePromise(servidor)));
}

function acharChromium() {
  const candidatos = [process.env.CHROMIUM_EXECUTABLE, process.env.CHROME_PATH].filter(Boolean);
  try {
    for (const e of readdirSync(join(homedir(), '.cache', 'ms-playwright'))) {
      if (e.startsWith('chromium_headless_shell-')) {
        candidatos.push(join(homedir(), '.cache', 'ms-playwright', e, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
      }
      if (e.startsWith('chromium-')) {
        candidatos.push(join(homedir(), '.cache', 'ms-playwright', e, 'chrome-linux', 'chrome'));
      }
    }
  } catch { /* sem cache local */ }
  candidatos.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser');
  return candidatos.find((p) => existsSync(p)) ?? null;
}

const executablePath = acharChromium();
if (!executablePath) { console.error('FALHOU: Chromium não encontrado (defina CHROMIUM_EXECUTABLE).'); process.exit(2); }
if (!existsSync(join(dist, 'index.html'))) { console.error('FALHOU: dist/ ausente — rode npm run build antes.'); process.exit(2); }

const servidor = await servir();
const url = `http://127.0.0.1:${servidor.address().port}/`;
const axeFonte = readFileSync(join(raiz, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
mkdirSync(baselines, { recursive: true });
let falhas = 0;
const browser = await chromium.launch({
  executablePath,
  args: ['--no-sandbox', '--font-render-hinting=none', '--disable-lcd-text', '--force-device-scale-factor=1'],
});
try {
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    const mensagens = [];
    page.on('console', (m) => mensagens.push(`${m.type()}: ${m.text()}`));
    page.on('pageerror', (e) => mensagens.push(`pageerror: ${e}`));
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(800);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 0) { console.error(`FALHOU ${vp.nome}: overflow horizontal de ${overflow}px`); falhas++; }

    // Avalia via CDP: addScriptTag inline violaria a CSP script-src 'self'.
    await page.evaluate(axeFonte);
    const axe = await page.evaluate(async () => {
      const r = await window.axe.run(document, { resultTypes: ['violations'] });
      return r.violations.map((v) => ({ id: v.id, impact: v.impact, ajuda: v.help }));
    });
    const graves = axe.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    if (graves.length) { console.error(`FALHOU ${vp.nome}: axe critical/serious: ${JSON.stringify(graves)}`); falhas++; }
    else console.log(`axe ${vp.nome}: 0 critical/serious (${axe.length} outras: ${axe.map((v) => `${v.id}/${v.impact}`).join(', ') || 'nenhuma'})`);

    if (mensagens.length) { console.error(`FALHOU ${vp.nome}: console não silencioso: ${mensagens.join(' | ')}`); falhas++; }

    if (!soAxe) {
      await page.evaluate(() => {
        const estilo = document.createElement('style');
        estilo.textContent = '::-webkit-scrollbar{display:none!important}html{scrollbar-width:none!important}';
        document.head.append(estilo);
      });
      await page.waitForTimeout(150);
      const foto = await page.screenshot({ fullPage: true });
      const arquivo = join(baselines, `${vp.nome}.png`);
      if (atualizar || !existsSync(arquivo)) {
        writeFileSync(arquivo, foto);
        console.log(`baseline ${vp.nome} ${atualizar ? 'atualizada' : 'criada'} (${foto.length} bytes)`);
      } else {
        const atual = PNG.sync.read(foto);
        const base = PNG.sync.read(readFileSync(arquivo));
        if (atual.width !== base.width || atual.height !== base.height) {
          console.error(`FALHOU ${vp.nome}: tamanho mudou ${base.width}x${base.height} -> ${atual.width}x${atual.height} (revisão visual necessária)`);
          falhas++;
        } else {
          const diff = new PNG({ width: atual.width, height: atual.height });
          const pixels = pixelmatch(base.data, atual.data, diff.data, atual.width, atual.height, { threshold: 0.1 });
          const razao = pixels / (atual.width * atual.height);
          console.log(`visual ${vp.nome}: ${pixels} pixels diferentes (${(razao * 100).toFixed(3)}%)`);
          // Tolerância 1%: antialiasing de fonte entre Chromium local e
          // Chrome do CI; quebra de layout real passa muito disso.
          if (razao > 0.01) { console.error(`FALHOU ${vp.nome}: regressão visual acima de 1%`); falhas++; }
        }
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
  servidor.close();
}
if (falhas) { console.error(`GATE VISUAL: ${falhas} falha(s).`); process.exit(1); }
console.log('OK: gate visual (regressão 3 viewports + axe + overflow + console zero).');
