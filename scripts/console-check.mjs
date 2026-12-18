/**
 * console-check.mjs — verificação A39 (console totalmente silencioso).
 *
 * Abre o site construído no Chromium headless com o Playwright
 * (playwright-core, devDependency — sem baixar navegador: o binário vem de
 * CHROMIUM_EXECUTABLE ou do chromium_headless_shell já instalado em
 * ~/.cache/ms-playwright; no CI usa o Chrome pré-instalado no runner).
 *
 * Captura TODAS as mensagens do console (log, info, warning, error),
 * exceções não tratadas (pageerror) e requisições falhadas durante o
 * carregamento + a interação básica (exposto, protegido, MCP com shell e erro de leitura), e sai com código
 * diferente de zero se houver qualquer mensagem — imprimindo a lista.
 *
 * Uso:
 *   CHROMIUM_EXECUTABLE=/caminho/do/chrome node scripts/console-check.mjs <url> [timeoutMs]
 */
import { chromium } from 'playwright-core';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const url = process.argv[2];
const timeoutMs = Number(process.argv[3] || 30000);

if (!url) {
  console.error('Uso: node scripts/console-check.mjs <url> [timeoutMs]');
  process.exit(2);
}

function findChromium() {
  const candidates = [];
  if (process.env.CHROMIUM_EXECUTABLE) candidates.push(process.env.CHROMIUM_EXECUTABLE);
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH);
  const cache = join(homedir(), '.cache', 'ms-playwright');
  try {
    for (const entry of readdirSync(cache)) {
      if (entry.startsWith('chromium_headless_shell-')) {
        candidates.push(join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
      }
      if (entry.startsWith('chromium-')) {
        candidates.push(join(cache, entry, 'chrome-linux', 'chrome'));
      }
    }
  } catch {
    // sem cache — tenta os binários do sistema
  }
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    candidates.push(p);
  }
  return candidates.find((p) => p && existsSync(p)) ?? null;
}

const executablePath = findChromium();
if (!executablePath) {
  console.error(
    'FALHOU: nenhum binário Chromium/Chrome encontrado.\n'
    + 'Defina CHROMIUM_EXECUTABLE com o caminho do binário (ex.: o chromium_headless_shell em ~/.cache/ms-playwright).',
  );
  process.exit(2);
}

const findings = [];
const seen = new Set();
function addFinding(source, type, text) {
  const key = `${source}|${type}|${text}`;
  if (seen.has(key)) return;
  seen.add(key);
  findings.push({ source, type, text });
}

let browser;
try {
  browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  page.on('console', (msg) => {
    addFinding('console', msg.type(), msg.text());
  });
  page.on('pageerror', (error) => {
    addFinding('exception', 'error', String(error));
  });
  page.on('requestfailed', (request) => {
    addFinding('request', 'error', `Failed to load resource: ${request.url()} (${request.failure()?.errorText ?? 'sem detalhe'})`);
  });

  await page.goto(url, { waitUntil: 'load', timeout: timeoutMs });
  await page.waitForTimeout(2500);

  const hero = await page.getByText('Denylist não é proteção. Seu agente sabe disso?').count();
  if (hero === 0) {
    console.error('FALHOU: o app não montou (hero ausente) — o check não vale.');
    process.exitCode = 2;
  } else {
    const exposto = await page.getByText('EXPOSTO — SHELL ALCANÇÁVEL').count()
      + await page.getByText('ATENÇÃO — AJUSTES NECESSÁRIOS').count();
    await page.getByRole('button', { name: 'Exemplo allowlist' }).click();
    await page.waitForTimeout(500);
    const protegido = await page.getByText('PROTEGIDO — ALLOWLIST + APROVAÇÃO').count();
    await page.getByRole('button', { name: 'Exemplo MCP com shell' }).click();
    await page.waitForTimeout(500);
    const mcp = await page.getByText('sobe um shell').count();
    await page.locator('#config').fill('{quebrado');
    await page.getByRole('button', { name: 'Auditar agora' }).click();
    await page.waitForTimeout(500);
    const erro = await page.getByText('NÃO DEU PARA LER').count();
    const bateria = await page.getByText('Bateria adversarial').count();
    if (!exposto || !protegido || !mcp || !erro) {
      console.error(`FALHOU: fluxo principal incompleto (exposto=${exposto} protegido=${protegido} mcp=${mcp} erro=${erro} bateria=${bateria}).`);
      process.exitCode = 2;
    }
  }
} catch (error) {
  console.error(`FALHOU: ${error.message}`);
  process.exitCode = process.exitCode ?? 1;
} finally {
  await browser?.close();
}

if (process.exitCode) process.exit(process.exitCode);

if (findings.length > 0) {
  console.error(`FALHOU: ${findings.length} mensagem(ns) no console (A39 exige zero):`);
  for (const f of findings) {
    console.error(`- [${f.source}/${f.type}] ${f.text}`);
  }
  process.exit(1);
}

console.log('OK: console totalmente silencioso — 0 mensagens (exposto, protegido, MCP com shell e erro de leitura conferidos).');
