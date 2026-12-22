// Regressão AUD-04 (2026-12-22): CLS 0,139 (1440px) e 0,170 (768px)
// porque o estado inicial era montado só pelo JS depois da primeira
// pintura, empurrando o rodapé. O index.html nasce pré-renderizado e
// src/main.js adota esse DOM; este teste trava as duas metades e a
// sincronia do laudo pré-renderizado com a bateria vigente.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { auditar, lerConfiguracao, BATERIA, CASOS } from '../src/lib/politica.js';

const html = readFileSync('index.html', 'utf8');
const main = readFileSync('src/main.js', 'utf8');

describe('CLS: estado inicial pré-renderizado', () => {
  it('index.html já traz hero, entrada e laudo antes de qualquer JS', () => {
    expect(html).toContain('Denylist não é proteção. Seu agente sabe disso?');
    expect(html).toContain('id="config"');
    expect(html).toContain('id="resultado"');
    expect(html).toContain('EXPOSTO — SHELL ALCANÇÁVEL');
    for (const acao of ['analisar', 'exemplo-denylist', 'exemplo-allowlist', 'exemplo-mcp', 'baixar-md', 'baixar-json']) {
      expect(html, acao).toContain(`data-acao="${acao}"`);
    }
  });

  it('laudo pré-renderizado está em sincronia com a bateria e o exemplo padrão', () => {
    const area = html.match(/<textarea id="config"[^>]*>([\s\S]*?)<\/textarea>/);
    expect(area).not.toBeNull();
    const { politica, erro } = lerConfiguracao(area[1]);
    expect(erro).toBeUndefined();
    const rel = auditar(politica);
    expect(html).toContain(`bateria v${BATERIA.versao}`);
    expect(html).toContain(`<span class="nota">${rel.nota}</span>`);
    expect(html).toContain(`${rel.resumo.permitidos} permitidos, ${rel.resumo.perguntados} perguntados, ${rel.resumo.negados} negados de ${rel.resumo.total}`);
    expect((html.match(/<li class="caso /g) || []).length).toBe(CASOS.length);
    expect((html.match(/<li class="achado /g) || []).length).toBe(rel.achados.length);
  });

  it('main.js adota o DOM pré-renderizado em vez de remontá-lo', () => {
    expect(main).toContain("document.getElementById('config')");
    expect(main).toContain('data-acao');
  });
});
