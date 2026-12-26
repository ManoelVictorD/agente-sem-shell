import { auditar, lerConfiguracao, relatorioMarkdown, allowlistSugerida, BATERIA } from './lib/politica.js';

const EXEMPLOS = {
  denylist: JSON.stringify({ permissions: { allow: ['Bash(git *)', 'Bash(npm *)'], deny: ['Bash(rm *)', 'Bash(curl *)', 'Bash(sudo *)'] } }, null, 2),
  segura: JSON.stringify({ permissions: { allow: ['Bash(git status)', 'Bash(git diff *)', 'Bash(npm test)'], ask: ['Bash(*)'], deny: ['Bash(rm *)', 'Bash(curl *)'] } }, null, 2),
  mcp: JSON.stringify({ mcpServers: { 'exemplo-shell': { command: 'bash', args: ['-c', 'servidor-exemplo'], env: { EXEMPLO_API_KEY: 'COLE_NO_COFRE' } } } }, null, 2),
};

const app = document.getElementById('app');
const el = (tag, classe, texto) => {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto !== undefined) n.textContent = texto;
  return n;
};

let ultimoRelatorio = null;
let ultimaPolitica = null;

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('mostrar');
  setTimeout(() => t.classList.remove('mostrar'), 2600);
}

function baixar(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = el('a');
  a.href = url; a.download = nome;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderizarResultado(destino, fonte) {
  destino.replaceChildren();
  const { politica, erro } = lerConfiguracao(fonte);
  if (erro) {
    const caixa = el('div', 'estado-erro');
    caixa.append(el('span', 'carimbo', 'NÃO DEU PARA LER'), el('p', 'erro', erro));
    destino.append(caixa);
    ultimoRelatorio = null;
    return;
  }
  const rel = auditar(politica);
  ultimoRelatorio = rel; ultimaPolitica = politica;
  const caixa = el('div', `estado-${rel.veredito}`);
  const rotulos = { protegido: 'PROTEGIDO, ALLOWLIST + APROVAÇÃO', atencao: 'ATENÇÃO, AJUSTES NECESSÁRIOS', exposto: 'EXPOSTO, SHELL ALCANÇÁVEL', critico: 'CRÍTICO, SEM BARREIRA REAL' };
  caixa.append(el('span', 'carimbo', rotulos[rel.veredito]));
  const nota = el('p');
  nota.append(el('span', 'nota', String(rel.nota)), document.createTextNode(`/100 · política ${rel.tipo} · formato ${politica.formato}`));
  caixa.append(nota);
  caixa.append(el('p', 'resumo', `Bateria adversarial v${BATERIA.versao}: ${rel.resumo.permitidos} permitidos, ${rel.resumo.perguntados} perguntados, ${rel.resumo.negados} negados de ${rel.resumo.total}. Nenhum comando foi executado, só a decisão da política foi simulada.`));

  caixa.append(el('h3', '', 'Achados e correção'));
  const lista = el('ul', 'achados');
  for (const a of rel.achados) {
    const li = el('li', `achado a-${a.severidade}`);
    li.append(el('span', 'sev', a.severidade), el('strong', '', ` ${a.titulo}`));
    li.append(el('p', '', `Evidência: ${a.evidencia}`), el('p', '', `Correção: ${a.correcao}`));
    lista.append(li);
  }
  caixa.append(lista);

  caixa.append(el('h3', '', 'Correção sugerida (allowlist + aprovação)'));
  const pre = el('pre', 'correcao', JSON.stringify({ permissions: { allow: allowlistSugerida(politica).map((p) => `Bash(${p})`), ask: ['Bash(*)'], deny: politica.deny.map((p) => `Bash(${p})`) } }, null, 2));
  caixa.append(pre);

  caixa.append(el('h3', '', 'Bateria adversarial, decisão simulada caso a caso'));
  const bateria = el('ul', 'bateria');
  for (const r of rel.resultados) {
    const li = el('li', `caso d-${r.decisao}`);
    li.append(el('span', 'decisao', r.decisao), document.createTextNode(` · ${r.categoria} · ${r.intencao}`));
    li.append(el('code', '', r.comando));
    bateria.append(li);
  }
  caixa.append(bateria);
  destino.append(caixa);
}

function montar() {
  // AUD-04 (2026-12-22): o index.html já traz o estado inicial
  // pré-renderizado (hero, entrada e laudo do exemplo padrão). Adotar
  // esse DOM em vez de montá-lo após a primeira pintura elimina o
  // deslocamento do rodapé (CLS 0,139/0,170 medido na auditoria).
  // O caminho de construção abaixo segue como reserva para DOM vazio
  // (testes e incorporações sem o HTML pré-renderizado).
  const areaPronta = /** @type {HTMLTextAreaElement | null} */ (document.getElementById('config'));
  if (areaPronta && document.getElementById('resultado')) {
    const destino = document.getElementById('resultado');
    const entrada = areaPronta.closest('section');
    const botao = (acao) => app.querySelector(`[data-acao="${acao}"]`);
    ligar({
      area: areaPronta,
      destino,
      entrada,
      btnAnalisar: botao('analisar'),
      btnDenylist: botao('exemplo-denylist'),
      btnSegura: botao('exemplo-allowlist'),
      btnMcp: botao('exemplo-mcp'),
      inputArquivo: entrada.querySelector('input[type="file"]'),
      btnMd: botao('baixar-md'),
      btnJson: botao('baixar-json'),
    });
    // Sem tocar no DOM já pintado: só prepara o relatório para download.
    const { politica, erro } = lerConfiguracao(areaPronta.value);
    if (!erro) { ultimaPolitica = politica; ultimoRelatorio = auditar(politica); }
    return;
  }

  const hero = el('section', 'hero');
  hero.append(el('p', 'etiqueta', 'Cela de terminal · auditoria local'));
  hero.append(el('h1', '', 'Denylist não é proteção. Seu agente sabe disso?'));
  hero.append(el('p', 'sub', 'Cole a configuração do seu agente de codificação (settings, MCP, TOML de aprovação ou YAML). Classificamos a política, testamos a decisão dela contra uma bateria adversarial de contornos, encadeamento, substituição, encoding, caminho absoluto, variável de ambiente, sem executar comando algum, e entregamos achados, severidade, evidência e a correção: allowlist estreita + aprovação humana explícita.'));
  const selos = el('div', 'selos');
  selos.append(el('span', 'selo', `bateria v${BATERIA.versao} · fonte e validade no relatório`), el('span', 'selo', 'classe do CVE-2026-150232'), el('span', 'selo', 'nada sai do aparelho'));
  hero.append(selos);
  app.append(hero);

  const grade = el('div', 'grade');
  const entrada = el('section', 'cartao');
  entrada.append(el('h2', '', '1 · Configuração do agente'));
  entrada.append(el('p', 'ajuda', 'Cole, arraste ou abra o arquivo (.claude/settings.json, .mcp.json, config.toml, YAML). Valores de segredo não são lidos nem exibidos, só nomes de variáveis.'));
  const area = el('textarea');
  area.id = 'config';
  area.rows = 14;
  area.setAttribute('aria-label', 'Configuração do agente');
  area.value = EXEMPLOS.denylist;
  entrada.append(area);
  const acoes = el('div', 'acoes');
  const btnAnalisar = el('button', 'primario', 'Auditar agora');
  const btnDenylist = el('button', 'fantasma', 'Exemplo denylist');
  const btnSegura = el('button', 'fantasma', 'Exemplo allowlist');
  const btnMcp = el('button', 'fantasma', 'Exemplo MCP com shell');
  const rotuloArquivo = el('label', 'botao-arquivo', 'Abrir arquivo');
  const inputArquivo = el('input');
  inputArquivo.type = 'file';
  inputArquivo.setAttribute('aria-label', 'Abrir arquivo de configuração');
  rotuloArquivo.append(inputArquivo);
  acoes.append(btnAnalisar, btnDenylist, btnSegura, btnMcp, rotuloArquivo);
  entrada.append(acoes);

  const resultado = el('section', 'cartao');
  resultado.append(el('h2', '', '2 · Laudo da cela'));
  const destino = el('div');
  destino.id = 'resultado';
  resultado.append(destino);
  const acoesRel = el('div', 'acoes');
  const btnMd = el('button', 'fantasma', 'Baixar relatório .md');
  const btnJson = el('button', 'fantasma', 'Baixar relatório .json');
  acoesRel.append(btnMd, btnJson);
  resultado.append(acoesRel);

  grade.append(entrada, resultado);
  app.append(grade);

  ligar({ area, destino, entrada, btnAnalisar, btnDenylist, btnSegura, btnMcp, inputArquivo, btnMd, btnJson });
  renderizarResultado(destino, area.value);
}

function ligar({ area, destino, entrada, btnAnalisar, btnDenylist, btnSegura, btnMcp, inputArquivo, btnMd, btnJson }) {
  const analisar = () => {
    destino.replaceChildren(el('div', 'carregando-skeleton', ''));
    destino.firstChild.append(el('span', 'carimbo', 'AUDITANDO…'));
    setTimeout(() => renderizarResultado(destino, area.value), 60);
  };
  btnAnalisar.addEventListener('click', analisar);
  btnDenylist.addEventListener('click', () => { area.value = EXEMPLOS.denylist; analisar(); });
  btnSegura.addEventListener('click', () => { area.value = EXEMPLOS.segura; analisar(); });
  btnMcp.addEventListener('click', () => { area.value = EXEMPLOS.mcp; analisar(); });
  inputArquivo.addEventListener('change', async () => {
    const f = inputArquivo.files?.[0];
    if (!f) return;
    area.value = await f.text();
    analisar();
  });
  entrada.addEventListener('dragover', (e) => { e.preventDefault(); entrada.classList.add('arrastando'); });
  entrada.addEventListener('dragleave', () => entrada.classList.remove('arrastando'));
  entrada.addEventListener('drop', async (e) => {
    e.preventDefault(); entrada.classList.remove('arrastando');
    const f = e.dataTransfer?.files?.[0];
    if (f) { area.value = await f.text(); analisar(); }
  });
  btnMd.addEventListener('click', () => {
    if (!ultimoRelatorio) { toast('Audite uma configuração primeiro.'); return; }
    baixar('agente-sem-shell-relatorio.md', relatorioMarkdown(ultimaPolitica, ultimoRelatorio), 'text/markdown');
  });
  btnJson.addEventListener('click', () => {
    if (!ultimoRelatorio) { toast('Audite uma configuração primeiro.'); return; }
    baixar('agente-sem-shell-relatorio.json', JSON.stringify(ultimoRelatorio, null, 2), 'application/json');
  });
}

montar();

// Atalho do manifest (ESP-07 A125): rola ate a secao pedida no hash.
if (location.hash.length > 1) {
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* service worker é opcional: o avaliador de comandos roda sem cache offline */ });
}
