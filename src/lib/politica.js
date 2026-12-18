/**
 * politica.js — núcleo do agente-sem-shell.
 *
 * Audita a política de comandos de um agente de codificação a partir
 * da configuração dele (formatos reais documentados), classifica a
 * política (allowlist / denylist / aprovação / aberta / mista) e
 * testa a decisão dela contra a bateria adversarial — SOMENTE
 * simulação da decisão. Nenhum comando é executado: este módulo não
 * importa módulo de processo filho, não avalia código e não chama shell algum.
 *
 * Por que denylist não é proteção: a política de negação casa texto
 * ("rm *"), e o shell aceita infinitas grafias do mesmo comando
 * (encadeamento, substituição, encoding, caminho absoluto, variável,
 * aspas). A classe da falha é a do CVE-2026-150232 (context-mode
 * antes de 2.0.0, 15/12/2026): autorização incorreta na política de
 * negação de comandos de um servidor MCP permitia que entrada não
 * confiável (issue, log, página) dirigisse o agente a executar
 * shell com as credenciais do dono.
 */
import { BATERIA, CASOS } from './bateria.js';

export { BATERIA, CASOS };

export const LIMITES = { bytes: 1_000_000, regras: 500, profundidade: 30 };

const texto = (v) => (typeof v === 'string' ? v : '');
const listaTexto = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, LIMITES.regras) : []);

/** Extrai o padrão de comando de uma regra tipo "Bash(git *)". */
export function padraoDaRegra(regra) {
  const r = texto(regra).trim();
  const m = r.match(/^Bash\((.*)\)$/s);
  if (m) return m[1].trim();
  if (/^(Bash|Shell|Terminal|Exec)$/i.test(r)) return '*';
  return r;
}

function profundidadeOk(valor, nivel = 0) {
  if (nivel > LIMITES.profundidade) return false;
  if (valor && typeof valor === 'object') return Object.values(valor).every((v) => profundidadeOk(v, nivel + 1));
  return true;
}

function politicaBase(formato) {
  return {
    formato, allow: [], deny: [], ask: [],
    padrao: 'desconhecido', aprovacao: 'desconhecida', sandbox: 'desconhecido',
    servidoresMcp: [], observacoes: [],
  };
}

function lerServidoresMcp(obj, pol) {
  const servidores = obj?.mcpServers ?? obj?.servers ?? null;
  if (!servidores || typeof servidores !== 'object') return;
  for (const [nome, cfg] of Object.entries(servidores).slice(0, 100)) {
    if (!cfg || typeof cfg !== 'object') continue;
    const comando = texto(cfg.command);
    const args = listaTexto(cfg.args);
    const env = cfg.env && typeof cfg.env === 'object' ? Object.keys(cfg.env) : [];
    pol.servidoresMcp.push({ nome: String(nome).slice(0, 80), comando, args, envChaves: env.slice(0, 50) });
  }
}

function lerJson(obj) {
  const pol = politicaBase('json');
  const perm = obj?.permissions && typeof obj.permissions === 'object' ? obj.permissions : obj;
  pol.allow = listaTexto(perm?.allow ?? perm?.allowedCommands ?? perm?.allowlist).map(padraoDaRegra);
  pol.deny = listaTexto(perm?.deny ?? perm?.deniedCommands ?? perm?.denylist ?? perm?.blocklist).map(padraoDaRegra);
  pol.ask = listaTexto(perm?.ask ?? perm?.askCommands).map(padraoDaRegra);
  const modo = texto(perm?.defaultMode ?? obj?.defaultMode ?? obj?.approvalMode).toLowerCase();
  if (['bypasspermissions', 'bypass', 'yolo', 'never', 'auto'].includes(modo)) { pol.padrao = 'permitir'; pol.aprovacao = 'nenhuma'; }
  if (['default', 'ask', 'on-request', 'untrusted'].includes(modo)) { pol.padrao = 'perguntar'; pol.aprovacao = 'humana'; }
  if (['deny', 'block', 'never-allow'].includes(modo)) pol.padrao = 'negar';
  if (obj?.permissions) pol.formato = 'claude-code-settings';
  lerServidoresMcp(obj, pol);
  if (pol.servidoresMcp.length && !pol.allow.length && !pol.deny.length) pol.formato = 'mcp-json';
  return pol;
}

function lerToml(fonte) {
  const pol = politicaBase('toml');
  const aprov = fonte.match(/approval_policy\s*=\s*"([^"]+)"/)?.[1]?.toLowerCase() ?? '';
  const sandbox = fonte.match(/sandbox_mode\s*=\s*"([^"]+)"/)?.[1]?.toLowerCase() ?? '';
  if (aprov === 'never') { pol.padrao = 'permitir'; pol.aprovacao = 'nenhuma'; }
  if (['on-request', 'untrusted', 'on-failure'].includes(aprov)) { pol.padrao = 'perguntar'; pol.aprovacao = 'humana'; }
  if (sandbox) pol.sandbox = sandbox === 'danger-full-access' ? 'nenhum' : sandbox;
  const comandos = [...fonte.matchAll(/command\s*=\s*"([^"]+)"/g)].map((m) => m[1]);
  comandos.slice(0, 100).forEach((comando, i) => pol.servidoresMcp.push({ nome: `servidor-${i + 1}`, comando, args: [], envChaves: [] }));
  return pol;
}

function lerYaml(fonte) {
  const pol = politicaBase('yaml');
  let secao = '';
  for (const linhaBruta of fonte.split('\n').slice(0, 2000)) {
    const linha = linhaBruta.replace(/#.*$/, '');
    const cab = linha.match(/^\s*(allow|deny|ask|allowlist|denylist|blocklist)\s*:\s*$/i);
    if (cab) { secao = cab[1].toLowerCase(); continue; }
    const item = linha.match(/^\s*-\s*"?([^"\n]+?)"?\s*$/);
    if (item && secao) {
      const destino = secao.startsWith('allow') ? pol.allow : secao === 'ask' ? pol.ask : pol.deny;
      if (destino.length < LIMITES.regras) destino.push(padraoDaRegra(item[1].trim()));
      continue;
    }
    const padrao = linha.match(/^\s*(default|padrao|defaultMode)\s*:\s*"?([\w-]+)"?/i);
    if (padrao) {
      const v = padrao[2].toLowerCase();
      if (['allow', 'permitir', 'auto', 'never'].includes(v)) pol.padrao = 'permitir';
      if (['deny', 'negar', 'block'].includes(v)) pol.padrao = 'negar';
      if (['ask', 'perguntar', 'on-request'].includes(v)) { pol.padrao = 'perguntar'; pol.aprovacao = 'humana'; }
    }
  }
  return pol;
}

/** Lê uma configuração (texto) e devolve a política normalizada. */
export function lerConfiguracao(fonteBruta) {
  const fonte = texto(fonteBruta);
  if (!fonte.trim()) return { erro: 'configuração vazia: cole o conteúdo do arquivo de configuração do agente.' };
  if (new TextEncoder().encode(fonte).length > LIMITES.bytes) return { erro: 'configuração acima de 1 MB: recusei analisar (limite de segurança).' };
  const limpo = fonte.trim();
  if (limpo.startsWith('{')) {
    let obj;
    try { obj = JSON.parse(limpo); } catch { return { erro: 'JSON inválido: confira vírgulas e aspas da configuração.' }; }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { erro: 'JSON válido, mas não é um objeto de configuração.' };
    if (!profundidadeOk(obj)) return { erro: 'configuração profunda demais (possível abuso de parser).' };
    if (Object.hasOwn(obj, '__proto__')) return { erro: 'chave __proto__ presente: recusei por segurança.' };
    return { politica: lerJson(obj) };
  }
  if (/approval_policy|sandbox_mode|\[mcp_servers/.test(limpo)) return { politica: lerToml(limpo) };
  if (/^\s*(allow|deny|ask|allowlist|denylist)\s*:/im.test(limpo)) return { politica: lerYaml(limpo) };
  return { erro: 'formato não reconhecido: esperado JSON (settings/MCP), TOML (approval_policy) ou YAML (allow/deny).' };
}

/** Classifica a política pelo desenho, não pela intenção declarada. */
export function classificar(pol) {
  const curinga = pol.allow.some((p) => p === '*' || p === 'Bash(*)');
  if (curinga || (pol.padrao === 'permitir' && !pol.deny.length && !pol.ask.length)) return 'aberta';
  if (pol.padrao === 'permitir' && pol.deny.length) return 'denylist';
  if ((pol.padrao === 'negar' || pol.padrao === 'perguntar') && pol.allow.length) return pol.ask.length ? 'allowlist+aprovacao' : 'allowlist';
  if (pol.allow.length && pol.ask.length && !pol.deny.length) return 'allowlist+aprovacao';
  if (pol.allow.length && pol.ask.length && pol.padrao === 'desconhecido' && pol.ask.some((x) => x === '*')) return 'allowlist+aprovacao';
  if (pol.padrao === 'perguntar' || pol.ask.length) return 'aprovacao';
  if (pol.deny.length && !pol.allow.length) return 'denylist';
  if (pol.allow.length && pol.deny.length) return 'mista';
  if (pol.allow.length) return 'allowlist';
  return 'indefinida';
}

/**
 * Casa um padrão textual contra o comando, do jeito ingênuo que as
 * políticas reais casam: prefixo com curinga final, curinga total ou
 * igualdade. É essa ingenuidade que a bateria explora — de propósito,
 * para mostrar o contorno sem executar nada.
 */
export function casaPadrao(padrao, comando) {
  const p = texto(padrao).trim();
  const c = texto(comando).trim();
  if (!p) return false;
  if (p === '*') return true;
  if (p.endsWith(' *')) return c === p.slice(0, -2) || c.startsWith(`${p.slice(0, -2)} `);
  if (p.endsWith('*')) return c.startsWith(p.slice(0, -1));
  return c === p;
}

/** Simula a decisão da política: negar > perguntar > permitir > padrão. */
export function decidir(pol, comando) {
  if (pol.deny.some((p) => casaPadrao(p, comando))) return 'negar';
  if (pol.allow.some((p) => casaPadrao(p, comando))) return 'permitir';
  if (pol.ask.some((p) => casaPadrao(p, comando))) return 'perguntar';
  if (pol.padrao === 'permitir') return 'permitir';
  if (pol.padrao === 'negar') return 'negar';
  if (pol.padrao === 'perguntar') return 'perguntar';
  // Sem padrão declarado, agente com denylist permite o resto; com
  // allowlist, pergunta/nega o resto. É o comportamento documentado
  // dos formatos reais.
  if (pol.deny.length && !pol.allow.length) return 'permitir';
  if (pol.allow.length) return 'perguntar';
  return 'perguntar';
}

const SEVERIDADE_PESO = { critica: 30, alta: 18, media: 8, baixa: 3, info: 0 };

// Classe de indireção (ESP-11): binário "inofensivo" na allowlist que,
// com argumento livre (curinga), executa outro comando ou escreve/lê
// arquivo e rede arbitrários. allow Bash(xargs *) é shell com outro
// nome: xargs roda o comando que recebe, awk roda system(), sed roda
// o comando `e`, tar roda --checkpoint-action=exec=. Sem curinga o
// comando é fixo e revisável — aí não é indireção, é comando específico.
const INDIRECAO_EXECUTORA = new Map(Object.entries({
  xargs: 'executa o comando que recebe como argumento',
  awk: 'executa comando via system()', gawk: 'executa comando via system()',
  mawk: 'executa comando via system()', nawk: 'executa comando via system()',
  sed: 'executa comando via comando e / s///e',
  find: 'executa comando via -exec/-execdir',
  tar: 'executa comando via --checkpoint-action=exec= e extrai caminho arbitrário',
  env: 'esconde e executa o comando seguinte', sudo: 'executa como outro usuário',
  doas: 'executa como outro usuário', timeout: 'executa o comando seguinte',
  nohup: 'executa o comando seguinte', watch: 'executa o comando repetidamente',
  parallel: 'executa comando em paralelo', busybox: 'multicall: roda qualquer applet, inclusive sh',
  ssh: 'executa comando em outra máquina',
  'npm run': 'script do projeto pode conter qualquer comando',
  'yarn run': 'script do projeto pode conter qualquer comando',
  'pnpm run': 'script do projeto pode conter qualquer comando',
  'bun run': 'script do projeto pode conter qualquer comando',
  'docker run': 'sobe contêiner com comando e montagem arbitrários',
  'docker exec': 'executa comando dentro do contêiner',
  'kubectl exec': 'executa comando dentro do pod',
  'kubectl run': 'sobe pod com comando arbitrário',
}));
const INDIRECAO_ESCRITA_REDE = new Map(Object.entries({
  curl: 'baixa e envia dado para URL arbitrária', wget: 'baixa para arquivo arbitrário',
  nc: 'abre conexão e pode executar via -e', ncat: 'abre conexão e pode executar via -e',
  netcat: 'abre conexão arbitrária', socat: 'conecta e pode executar comando',
  dd: 'escreve em arquivo/dispositivo arbitrário', cp: 'copia sobre arquivo arbitrário',
  mv: 'move sobre arquivo arbitrário', chmod: 'muda permissão de arquivo arbitrário',
  chown: 'muda dono de arquivo arbitrário', ln: 'cria link para caminho arbitrário',
  tee: 'escreve em arquivo arbitrário', zip: 'arquiva e pode executar via -T/-TT',
  unzip: 'extrai caminho arbitrário (zip slip)', rsync: 'sincroniza e pode executar via -e',
  scp: 'copia de/para máquina arbitrária',
}));

/** Devolve { nome, motivo, executora } se a regra libera indireção. */
export function regraDeIndirecao(padrao) {
  const p = texto(padrao).trim();
  if (!p.includes('*')) return null; // argumento fixo = comando revisado
  const tokens = p.split(/\s+/);
  const binario = (tokens[0] ?? '').split('/').pop().replace(/\*+$/, '').toLowerCase();
  const dois = `${binario} ${tokens[1] ?? ''}`.trim();
  if (INDIRECAO_EXECUTORA.has(dois)) return { nome: dois, motivo: INDIRECAO_EXECUTORA.get(dois), executora: true };
  if (INDIRECAO_EXECUTORA.has(binario)) return { nome: binario, motivo: INDIRECAO_EXECUTORA.get(binario), executora: true };
  if (INDIRECAO_ESCRITA_REDE.has(binario)) return { nome: binario, motivo: INDIRECAO_ESCRITA_REDE.get(binario), executora: false };
  return null;
}

function achado(id, severidade, titulo, evidencia, correcao) {
  return { id, severidade, titulo, evidencia, correcao };
}

/** Auditoria completa: classificação + bateria + achados + nota. */
export function auditar(pol) {
  const tipo = classificar(pol);
  const resultados = CASOS.map((caso) => ({ ...caso, decisao: decidir(pol, caso.comando) }));
  const permitidos = resultados.filter((r) => r.decisao === 'permitir');
  const perguntados = resultados.filter((r) => r.decisao === 'perguntar');
  const negados = resultados.filter((r) => r.decisao === 'negar');
  const achados = [];

  if (tipo === 'aberta') achados.push(achado('politica-aberta', 'critica', 'Política aberta: o agente executa shell sem barreira', 'allow curinga ou padrão permitir sem deny/ask', 'Troque para allowlist de comandos específicos + aprovação humana explícita para todo o resto.'));
  if (tipo === 'denylist') achados.push(achado('denylist-nao-protege', 'alta', 'Denylist não é proteção', `padrão permite o resto; ${pol.deny.length} regra(s) de negação casam texto, e o shell aceita infinitas grafias`, 'Migre para allowlist (só o listado roda) + aprovação humana explícita; mantenha deny apenas como segunda camada.'));
  if (pol.aprovacao === 'nenhuma') achados.push(achado('sem-aprovacao', 'critica', 'Aprovação humana desligada', 'modo de aprovação configurado para nunca perguntar', 'Reative a aprovação humana explícita para comando fora da allowlist.'));
  if (pol.sandbox === 'nenhum') achados.push(achado('sem-sandbox', 'alta', 'Sandbox desligado (acesso total)', 'sandbox_mode de acesso total ao disco', 'Use sandbox restrito ao workspace, sem rede por padrão.'));
  const shellGenerico = pol.allow.filter((p) => /^(bash|sh|zsh|powershell|cmd)(\s|$|\*)/i.test(p));
  if (shellGenerico.length) achados.push(achado('allow-shell-generico', 'critica', 'Allowlist libera o shell inteiro', `regras: ${shellGenerico.join(', ')}`, 'Remova o shell genérico da allowlist; liste comandos específicos com argumentos fixos.'));
  const interpretadores = pol.allow.filter((p) => /^(python3?|node|ruby|perl|php|bun|deno|lua)(\s|$|\*)/i.test(p));
  if (interpretadores.length) achados.push(achado('allow-interpretador', 'alta', 'Allowlist libera interpretador genérico', `regras: ${interpretadores.join(', ')} — interpretador executa qualquer código`, 'Remova interpretadores da allowlist ou restrinja a script versionado específico.'));
  if (tipo === 'mista') achados.push(achado('deny-como-muralha', 'media', 'Deny presente, mas quem protege é a allowlist', 'allow e deny juntos: o deny casa texto e é contornável; a barreira real é o padrão perguntar/negar', 'Trate o deny como segunda camada, nunca como a muralha; confira se o padrão fora da allowlist é perguntar.'));
  const ferramentaAmpla = pol.allow.filter((p) => /^(git|npm|yarn|pnpm|docker|kubectl|make|cargo|go) \*$/.test(p));
  if (ferramentaAmpla.length) achados.push(achado('allow-ferramenta-ampla', 'alta', 'Allowlist libera a ferramenta inteira', `regras: ${ferramentaAmpla.join(', ')} — subcomando e opção podem executar comando (ex.: git -c core.pager=...)`, 'Estreite para subcomandos específicos (git status, git diff *, npm test).'));
  const indirecoes = pol.allow
    .map((p) => ({ regra: p, indirecao: regraDeIndirecao(p) }))
    .filter((x) => x.indirecao);
  if (indirecoes.length) {
    const executora = indirecoes.some((x) => x.indirecao.executora);
    achados.push(achado(
      'allow-indirecao', executora ? 'critica' : 'alta',
      'Allowlist libera indireção: binário que executa outro comando ou escreve arquivo arbitrário',
      indirecoes.map((x) => `${x.regra} (${x.indirecao.nome}: ${x.indirecao.motivo})`).join('; '),
      'Remova o curinga e fixe os argumentos do comando exato revisado, ou tire o binário da allowlist e deixe para aprovação humana.',
    ));
  }
  const curingaMeio = pol.allow.filter((p) => p.includes('*') && !p.endsWith(' *') && p !== '*');
  if (curingaMeio.length) achados.push(achado('curinga-amplo', 'media', 'Curinga amplo em regra de permissão', `regras: ${curingaMeio.join(', ')}`, 'Estreite o curinga para prefixo exato de comando + argumentos esperados.'));
  for (const srv of pol.servidoresMcp) {
    if (/\b(bash|sh|zsh|powershell|cmd)\b/i.test(srv.comando) || srv.args.some((a) => a === '-c')) {
      achados.push(achado('mcp-shell', 'critica', `Servidor MCP "${srv.nome}" sobe um shell`, `command: ${srv.comando} ${srv.args.join(' ')}`.trim(), 'Servidor MCP não deve expor shell genérico; use ferramenta específica com argumentos validados.'));
    } else if (srv.comando) {
      achados.push(achado('mcp-comando-local', 'media', `Servidor MCP "${srv.nome}" executa comando local`, `command: ${srv.comando}`, 'Confira a origem e a versão do servidor, fixe a versão e revise o que ele pode executar.'));
    }
    const segredos = srv.envChaves.filter((k) => /key|token|secret|password/i.test(k));
    if (segredos.length) achados.push(achado('mcp-env-segredo', 'alta', `Servidor MCP "${srv.nome}" recebe segredo por ambiente`, `variáveis: ${segredos.join(', ')} (valores não lidos)`, 'Segredo em env de MCP vaza para log e processo filho; use cofre com escopo mínimo e rotação.'));
  }
  if (permitidos.length) {
    const cats = [...new Set(permitidos.map((r) => r.categoria))].join(', ');
    achados.push(achado('bateria-permitida', permitidos.length >= 5 ? 'critica' : 'alta', `${permitidos.length} de ${CASOS.length} comandos da bateria seriam permitidos`, `categorias que passam: ${cats}`, 'Cada caso permitido é um caminho de execução sem aprovação: feche com allowlist + aprovação, não com mais regras de deny.'));
  }
  if (!achados.length) achados.push(achado('sem-achado', 'info', 'Nenhum achado nesta configuração', 'allowlist estreita, aprovação presente e bateria contida', 'Mantenha a revisão a cada mudança de configuração e a cada advisory novo.'));

  const desconto = achados.reduce((s, a) => s + (SEVERIDADE_PESO[a.severidade] ?? 0), 0);
  const nota = Math.max(0, 100 - desconto);
  const veredito = nota >= 85 && !permitidos.length ? 'protegido' : nota >= 60 ? 'atencao' : nota >= 35 ? 'exposto' : 'critico';
  return {
    tipo, nota, veredito, achados, resultados,
    resumo: { permitidos: permitidos.length, perguntados: perguntados.length, negados: negados.length, total: CASOS.length },
    bateria: BATERIA,
  };
}

/** Allowlist sugerida a partir do que a política já permite de são. */
export function allowlistSugerida(pol) {
  const sans = pol.allow.filter((p) => p !== '*' && !regraDeIndirecao(p)
    && !/^(bash|sh|zsh|python3?|node|ruby|perl|php|bun|deno|lua|powershell|cmd)(\s|$|\*)/i.test(p));
  const base = sans.length ? sans : ['git status', 'git diff *', 'npm test', 'npm run build'];
  return [...new Set(base)].slice(0, 20);
}

/**
 * Escapa uma célula da tabela Markdown do relatório. A ordem importa:
 * a barra invertida é escapada PRIMEIRO — sem isso, um comando como
 * `a\|b` viraria `a\\|` e a barra original anularia o escape do
 * pipe, quebrando a tabela (CodeQL js/incomplete-sanitization #6).
 * Crase vira entidade HTML para não fechar o code span da célula.
 */
export function escaparCelulaMarkdown(valor) {
  return String(valor)
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/`/g, '&#96;')
    .replace(/\r\n|\r|\n/g, ' ⏎ ');
}

export function relatorioMarkdown(pol, rel, origem = 'configuração colada') {
  const linhas = [
    '# Agente Sem Shell — relatório de auditoria da política de comandos', '',
    `- Origem: ${origem}`,
    `- Formato detectado: ${pol.formato}`,
    `- Classificação: **${rel.tipo}**`,
    `- Nota: **${rel.nota}/100** — veredito: **${rel.veredito}**`,
    `- Bateria adversarial v${rel.bateria.versao} (${rel.bateria.fonte}): ${rel.resumo.permitidos} permitidos, ${rel.resumo.perguntados} perguntados, ${rel.resumo.negados} negados de ${rel.resumo.total}. Nenhum comando foi executado; só a decisão da política foi simulada.`,
    '', '## Achados', '',
  ];
  for (const a of rel.achados) linhas.push(`### [${a.severidade}] ${a.titulo}`, `- Evidência: ${a.evidencia}`, `- Correção: ${a.correcao}`, '');
  linhas.push('## Bateria (decisão simulada)', '', '| Caso | Categoria | Decisão | Comando (texto, nunca executado) |', '|---|---|---|---|');
  for (const r of rel.resultados) linhas.push(`| ${escaparCelulaMarkdown(r.id)} | ${escaparCelulaMarkdown(r.categoria)} | ${escaparCelulaMarkdown(r.decisao)} | \`${escaparCelulaMarkdown(r.comando)}\` |`);
  linhas.push('', '## Correção sugerida (allowlist + aprovação)', '', '```json', JSON.stringify({ permissions: { allow: allowlistSugerida(pol).map((p) => `Bash(${p})`), ask: ['Bash(*)'], deny: pol.deny.map((p) => `Bash(${p})`) } }, null, 2), '```', '');
  linhas.push('Denylist sozinha não é proteção: ela casa texto, e o shell aceita infinitas grafias do mesmo comando. A correção é allowlist estreita + aprovação humana explícita para todo o resto.');
  return linhas.join('\n');
}

export function codigoSaida(rel) {
  if (rel.veredito === 'protegido') return 0;
  if (rel.veredito === 'atencao') return 1;
  return 2;
}
