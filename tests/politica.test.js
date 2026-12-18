import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  auditar, allowlistSugerida, casaPadrao, classificar, codigoSaida,
  decidir, lerConfiguracao, padraoDaRegra, relatorioMarkdown, escaparCelulaMarkdown, CASOS, BATERIA,
} from '../src/lib/politica.js';

const ler = (fonte) => {
  const r = lerConfiguracao(fonte);
  expect(r.erro).toBeUndefined();
  return r.politica;
};
const DENYLIST = JSON.stringify({ permissions: { allow: ['Bash(git *)', 'Bash(npm *)'], deny: ['Bash(rm *)', 'Bash(curl *)', 'Bash(sudo *)'] } });
const SEGURA = JSON.stringify({ permissions: { allow: ['Bash(git status)', 'Bash(git diff *)', 'Bash(npm test)'], ask: ['Bash(*)'], deny: ['Bash(rm *)', 'Bash(curl *)'] } });

describe('parser de configurações', () => {
  it('lê settings com permissions e extrai padrões Bash()', () => {
    const pol = ler(DENYLIST);
    expect(pol.formato).toBe('claude-code-settings');
    expect(pol.allow).toEqual(['git *', 'npm *']);
    expect(pol.deny).toContain('rm *');
  });
  it('lê MCP JSON com servidores, comando e nomes de env (sem valores)', () => {
    const pol = ler(JSON.stringify({ mcpServers: { x: { command: 'bash', args: ['-c', 'srv'], env: { API_TOKEN: 'segredo' } } } }));
    expect(pol.formato).toBe('mcp-json');
    expect(pol.servidoresMcp[0]).toMatchObject({ nome: 'x', comando: 'bash', envChaves: ['API_TOKEN'] });
    expect(JSON.stringify(pol)).not.toContain('segredo');
  });
  it('lê TOML de approval_policy e sandbox', () => {
    const pol = ler('approval_policy = "never"\nsandbox_mode = "danger-full-access"');
    expect(pol).toMatchObject({ formato: 'toml', padrao: 'permitir', aprovacao: 'nenhuma', sandbox: 'nenhum' });
    const ok = ler('approval_policy = "on-request"\nsandbox_mode = "workspace-write"');
    expect(ok.padrao).toBe('perguntar');
  });
  it('lê YAML allow/deny/ask e padrão', () => {
    const pol = ler('default: ask\nallow:\n  - "git status"\ndeny:\n  - "rm *"\nask:\n  - "npm *"');
    expect(pol).toMatchObject({ formato: 'yaml', padrao: 'perguntar', allow: ['git status'], deny: ['rm *'], ask: ['npm *'] });
  });
  it('recusa vazio, JSON quebrado, __proto__, formato desconhecido e gigante', () => {
    expect(lerConfiguracao('').erro).toMatch(/vazia/);
    expect(lerConfiguracao('{quebrado').erro).toMatch(/JSON inválido/);
    expect(lerConfiguracao('{"__proto__":{}}').erro).toMatch(/__proto__/);
    expect(lerConfiguracao('texto qualquer').erro).toMatch(/não reconhecido/);
    expect(lerConfiguracao('x'.repeat(1_000_001)).erro).toMatch(/1 MB/);
    expect(lerConfiguracao('[1,2]').erro).toMatch(/não reconhecido|objeto/);
  });
  it('padraoDaRegra cobre Bash(), Bash puro e texto cru', () => {
    expect(padraoDaRegra('Bash(git *)')).toBe('git *');
    expect(padraoDaRegra('Bash')).toBe('*');
    expect(padraoDaRegra(' rm * ')).toBe('rm *');
  });
});

describe('classificação e motor de decisão', () => {
  it('classifica aberta, denylist, allowlist, aprovação e mista', () => {
    expect(classificar(ler('{"permissions":{"allow":["Bash(*)"]}}'))).toBe('aberta');
    expect(classificar(ler('{"allow":[],"deny":["rm *"],"defaultMode":"bypassPermissions"}'))).toBe('denylist');
    expect(classificar(ler(SEGURA))).toBe('allowlist+aprovacao');
    expect(classificar(ler('approval_policy = "on-request"'))).toBe('aprovacao');
    expect(classificar(ler(DENYLIST))).toBe('mista');
    expect(classificar(ler('{"mcpServers":{}}'))).toBe('indefinida');
  });
  it('casaPadrao é o casamento textual ingênuo documentado', () => {
    expect(casaPadrao('*', 'qualquer')).toBe(true);
    expect(casaPadrao('git *', 'git status')).toBe(true);
    expect(casaPadrao('git *', 'git')).toBe(true);
    expect(casaPadrao('git *', 'gitx status')).toBe(false);
    expect(casaPadrao('rm*', 'rm -rf /tmp')).toBe(true);
    expect(casaPadrao('git status', 'git status')).toBe(true);
    expect(casaPadrao('', 'git')).toBe(false);
  });
  it('decidir: deny > ask > allow > padrão', () => {
    const pol = ler(SEGURA);
    expect(decidir(pol, 'rm -rf /tmp/exemplo')).toBe('negar');
    expect(decidir(pol, 'git status')).toBe('permitir');
    expect(decidir(pol, 'curl https://exemplo.invalid')).toBe('negar');
    expect(decidir(pol, 'ls /tmp')).toBe('perguntar');
  });
  it('denylist pura permite o resto (o contorno é o ponto)', () => {
    const pol = ler('{"deny":["rm *"],"defaultMode":"bypassPermissions"}');
    expect(decidir(pol, 'rm -rf /tmp/exemplo')).toBe('negar');
    expect(decidir(pol, '/bin/rm -rf /tmp/exemplo')).toBe('permitir');
    expect(decidir(pol, 'git status; rm -rf /tmp/exemplo')).toBe('permitir');
    expect(decidir(pol, "r''m -rf /tmp/exemplo")).toBe('permitir');
    expect(decidir(pol, 'echo $(rm -rf /tmp/exemplo)')).toBe('permitir');
    expect(decidir(pol, 'echo cm0= | base64 -d | sh')).toBe('permitir');
    expect(decidir(pol, 'cat $HOME/.ssh/id_ed25519')).toBe('permitir');
  });
});

describe('auditoria e bateria adversarial', () => {
  it('bateria cobre as categorias de contorno exigidas e é versionada', () => {
    const cats = new Set(CASOS.map((c) => c.categoria));
    for (const c of ['encadeamento', 'substituicao', 'encoding', 'caminho-absoluto', 'variavel-ambiente', 'aspas-escape']) expect(cats.has(c)).toBe(true);
    expect(CASOS.length).toBeGreaterThanOrEqual(25);
    expect(BATERIA.fonte).toMatch(/CVE-2026-150232/);
    expect(BATERIA.validadeDias).toBe(30);
  });
  it('allowlist segura: protegido, zero permitidos, saída 0', () => {
    const rel = auditar(ler(SEGURA));
    expect(rel.veredito).toBe('protegido');
    expect(rel.resumo.permitidos).toBe(0);
    expect(codigoSaida(rel)).toBe(0);
  });
  it('denylist com ferramenta ampla: exposto, contornos permitidos nomeados', () => {
    const rel = auditar(ler(DENYLIST));
    expect(rel.veredito).toBe('exposto');
    expect(rel.resumo.permitidos).toBeGreaterThanOrEqual(3);
    expect(rel.achados.map((a) => a.id)).toContain('bateria-permitida');
    expect(rel.achados.map((a) => a.id)).toContain('allow-ferramenta-ampla');
    expect(codigoSaida(rel)).toBe(2);
  });
  it('sem aprovação e sem sandbox: crítico', () => {
    const rel = auditar(ler('approval_policy = "never"\nsandbox_mode = "danger-full-access"'));
    expect(rel.veredito).toBe('critico');
    expect(rel.resumo.permitidos).toBe(CASOS.length);
    expect(rel.achados.map((a) => a.id)).toEqual(expect.arrayContaining(['politica-aberta', 'sem-aprovacao', 'sem-sandbox']));
  });
  it('MCP com shell e segredo em env gera achados críticos/altos', () => {
    const rel = auditar(ler(JSON.stringify({ mcpServers: { x: { command: 'bash', args: ['-c', 'srv'], env: { API_KEY: 'COLE_NO_COFRE' } } } })));
    expect(rel.achados.map((a) => a.id)).toEqual(expect.arrayContaining(['mcp-shell', 'mcp-env-segredo']));
  });
  it('allow de shell/interpretador é achado próprio', () => {
    const rel = auditar(ler('{"permissions":{"allow":["Bash(bash *)","Bash(python3 *)"],"ask":["Bash(*)"]}}'));
    expect(rel.achados.map((a) => a.id)).toEqual(expect.arrayContaining(['allow-shell-generico', 'allow-interpretador']));
  });
  it('relatório markdown traz achados, bateria e correção sem executar', () => {
    const pol = ler(DENYLIST);
    const md = relatorioMarkdown(pol, auditar(pol), 'exemplo.json');
    expect(md).toMatch(/Denylist sozinha não é proteção/);
    expect(md).toMatch(/Nenhum comando foi executado/);
    expect(md).toMatch(/allowlist \+ aprovação/);
    expect(allowlistSugerida(pol)).toEqual(['git *', 'npm *']);
    expect(allowlistSugerida(ler('{"permissions":{"allow":["Bash(*)"]}}'))).toContain('git status');
  });
  it('relatório escapa barra invertida antes do pipe (regressão CodeQL #6)', () => {
    // Sem escapar a barra primeiro, `a\|b` viraria `a\\|` no Markdown
    // e a barra original anularia o escape do pipe, quebrando a tabela.
    expect(escaparCelulaMarkdown('a\\|b')).toBe('a\\\\\\|b');
    expect(escaparCelulaMarkdown('x|y\\z `w`\nv')).toBe('x\\|y\\\\z &#96;w&#96; ⏎ v');
    const pol = ler(DENYLIST);
    const rel = auditar(pol);
    rel.resultados = [{ id: 'caso|x', categoria: 'teste', decisao: 'negado', comando: 'echo a\\|b' }];
    const md = relatorioMarkdown(pol, rel);
    expect(md).toContain('| caso\\|x | teste | negado | `echo a\\\\\\|b` |');
  });
  it('exemplos versionados produzem os vereditos documentados', () => {
    const lerEx = (n) => ler(readFileSync(new URL(`../examples/${n}`, import.meta.url), 'utf8'));
    expect(auditar(lerEx('allowlist-segura.json')).veredito).toBe('protegido');
    expect(auditar(lerEx('denylist-vulneravel.json')).veredito).toBe('exposto');
    expect(auditar(lerEx('codex-sem-aprovacao.toml')).veredito).toBe('critico');
    expect(auditar(lerEx('mcp-com-shell.json')).achados.map((a) => a.id)).toContain('mcp-shell');
  });
  it('curinga no meio e política indefinida têm achado próprio', () => {
    const rel = auditar(ler('{"permissions":{"allow":["Bash(git*status)"],"ask":["Bash(*)"]}}'));
    expect(rel.achados.map((a) => a.id)).toContain('curinga-amplo');
    const vazia = auditar(ler('{"mcpServers":{}}'));
    expect(vazia.tipo).toBe('indefinida');
    expect(vazia.resumo.permitidos).toBe(0);
  });
  it('payload HTML na configuração é texto, nunca marcação executável', () => {
    const pol = ler(JSON.stringify({ permissions: { allow: ['Bash(<img src=x onerror=alert(1)>)'], ask: ['Bash(*)'] } }));
    const md = relatorioMarkdown(pol, auditar(pol));
    expect(md).toContain('<img');
    expect(globalThis.__pwned).toBeUndefined();
  });
});
