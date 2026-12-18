// @vitest-environment jsdom
// Estados da UI: sucesso (protegido), exposto, erro de leitura e
// carregando — renderizados de verdade no DOM.
import { describe, expect, it, vi } from 'vitest';

describe('estados da UI', () => {
  it('monta exposto, troca para protegido, erro e carregando', async () => {
    document.body.innerHTML = '<main id="app"></main><div id="toast"></div>';
    await import('../src/main.js');
    expect(document.body.textContent).toContain('Denylist não é proteção');
    expect(document.body.textContent).toContain('EXPOSTO — SHELL ALCANÇÁVEL');

    const botoes = [...document.querySelectorAll('button')];
    botoes.find((b) => b.textContent === 'Exemplo allowlist').click();
    expect(document.body.textContent).toContain('AUDITANDO…');
    await vi.waitFor(() => expect(document.body.textContent).toContain('PROTEGIDO — ALLOWLIST + APROVAÇÃO'));

    const area = document.querySelector('#config');
    area.value = '{quebrado';
    botoes.find((b) => b.textContent === 'Auditar agora').click();
    await vi.waitFor(() => expect(document.body.textContent).toContain('NÃO DEU PARA LER'));

    area.value = '';
    botoes.find((b) => b.textContent === 'Auditar agora').click();
    await vi.waitFor(() => expect(document.body.textContent).toContain('configuração vazia'));
  });
});
