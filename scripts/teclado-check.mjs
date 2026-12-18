// Teclado em uso (ESP-16): ordem de tabulacao e foco visivel no HTML
// servido, sem dependencia nova. Falha (exit 1) se regredir.
import { readFileSync, existsSync } from 'node:fs';
const alvo = ['index.html','public/index.html','dist/index.html'].find(existsSync);
if (!alvo) { console.error('sem index.html'); process.exit(1); }
let html = readFileSync(alvo, 'utf8');
for (const m of html.matchAll(/href="\.?\/?([^"]+\.css)"/g)) { const cssLinkado=[m[1],'src/'+m[1].split('/').pop()].find(existsSync); if (cssLinkado) html += readFileSync(cssLinkado,'utf8'); }
if (existsSync('src/styles.css')) html += readFileSync('src/styles.css','utf8');
const erros = [];
if (!html.includes('skip-link')) erros.push('sem skip link');
if (!html.includes(':focus-visible')) erros.push('sem foco visivel');
if (!html.includes('prefers-reduced-motion')) erros.push('sem movimento reduzido');
const focaveis = [...html.matchAll(/<(a|button|input|select|textarea)\b[^>]*>/gi)]
  .filter(m => !/tabindex\s*=\s*"-1"/.test(m[0]) && !/\bdisabled\b/.test(m[0]));
const positivos = focaveis.filter(m => /tabindex\s*=\s*"[1-9]/.test(m[0]));
if (positivos.length) erros.push('tabindex positivo quebra a ordem natural');
if (erros.length) { console.error('teclado:', erros.join('; ')); process.exit(1); }
console.log(`teclado ok: ${focaveis.length} focaveis em ordem natural, skip link e foco presentes`);
