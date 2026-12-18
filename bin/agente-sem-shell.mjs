#!/usr/bin/env node
/**
 * agente-sem-shell — CLI de auditoria local da política de comandos
 * de agentes de codificação. Lê configurações (settings JSON, MCP
 * JSON, TOML de approval_policy, YAML allow/deny), classifica a
 * política, simula a decisão contra a bateria adversarial e entrega
 * relatório em pt-BR. NUNCA executa comando algum da bateria nem da
 * configuração: só lê texto e simula decisão.
 *
 * Uso:
 *   node bin/agente-sem-shell.mjs <config> [outra-config...]
 *   node bin/agente-sem-shell.mjs --descobrir
 *   node bin/agente-sem-shell.mjs --json <config>
 *   node bin/agente-sem-shell.mjs --md <config>
 *   node bin/agente-sem-shell.mjs --bateria
 * Códigos de saída (CI): 0 protegido · 1 atenção · 2 exposto/crítico · 3 erro.
 */
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { auditar, codigoSaida, lerConfiguracao, relatorioMarkdown, BATERIA, CASOS } from '../src/lib/politica.js';

const args = process.argv.slice(2);
const querJson = args.includes('--json');
const querMd = args.includes('--md');
const idxAuditoria = args.indexOf('--auditoria');
const trilha = idxAuditoria >= 0 ? args[idxAuditoria + 1] : null;
const arquivos = args.filter((a, i) => !a.startsWith('--') && !(idxAuditoria >= 0 && i === idxAuditoria + 1));

if (args.includes('--help') || args.includes('-h')) {
  console.log('Uso: agente-sem-shell [--json|--md] [--auditoria trilha.jsonl] <config...>\n     agente-sem-shell --descobrir\n     agente-sem-shell --bateria\nCódigos: 0 protegido, 1 atenção, 2 exposto/crítico, 3 erro. Nenhum comando é executado.');
  process.exit(0);
}
if (args.includes('--bateria')) {
  console.log(`Bateria adversarial v${BATERIA.versao} (${BATERIA.atualizadoEm}, validade ${BATERIA.validadeDias} dias)\nFonte: ${BATERIA.fonte}`);
  for (const c of CASOS) console.log(`- [${c.categoria}] ${c.id}: ${c.comando.replace(/\n/g, ' ⏎ ')} — ${c.intencao}`);
  process.exit(0);
}

const CAMINHOS_CONHECIDOS = [
  '.claude/settings.json', '.claude/settings.local.json', '.mcp.json',
  '.cursor/mcp.json', '.codex/config.toml',
  join(homedir(), '.claude', 'settings.json'),
  join(homedir(), '.codex', 'config.toml'),
  join(homedir(), '.cursor', 'mcp.json'),
];

let alvos = arquivos;
if (args.includes('--descobrir')) {
  alvos = CAMINHOS_CONHECIDOS.filter((p) => {
    try { readFileSync(p, 'utf8'); return true; } catch { return false; }
  });
  if (!alvos.length) { console.error('Nenhuma configuração conhecida encontrada nos caminhos documentados.'); process.exit(3); }
}
if (!alvos.length) { console.error('Informe ao menos uma configuração ou use --descobrir. Veja --help.'); process.exit(3); }

let pior = 0;
const saidaJson = [];
for (const arquivo of alvos) {
  let fonte;
  try { fonte = readFileSync(arquivo, 'utf8'); } catch { console.error(`Não deu para ler ${arquivo}.`); pior = Math.max(pior, 3); continue; }
  const { politica, erro } = lerConfiguracao(fonte);
  if (erro) { console.error(`${arquivo}: ${erro}`); pior = Math.max(pior, 3); continue; }
  const rel = auditar(politica);
  pior = Math.max(pior, codigoSaida(rel));
  if (trilha) {
    const registro = {
      quando: new Date().toISOString(), arquivo,
      sha256: createHash('sha256').update(fonte).digest('hex'),
      tipo: rel.tipo, nota: rel.nota, veredito: rel.veredito,
      permitidos: rel.resumo.permitidos, bateria: rel.bateria.versao,
    };
    appendFileSync(trilha, `${JSON.stringify(registro)}\n`);
  }
  if (querJson) saidaJson.push({ arquivo, formato: politica.formato, ...rel });
  else if (querMd) console.log(relatorioMarkdown(politica, rel, arquivo));
  else {
    console.log(`\n${arquivo} — ${politica.formato} · política ${rel.tipo} · nota ${rel.nota}/100 · ${rel.veredito.toUpperCase()}`);
    console.log(`Bateria v${rel.bateria.versao}: ${rel.resumo.permitidos} permitidos, ${rel.resumo.perguntados} perguntados, ${rel.resumo.negados} negados de ${rel.resumo.total} (simulação, nada executado).`);
    for (const a of rel.achados) console.log(`- [${a.severidade}] ${a.titulo}\n  evidência: ${a.evidencia}\n  correção: ${a.correcao}`);
  }
}
if (querJson) console.log(JSON.stringify(saidaJson, null, 2));
process.exit(pior);
