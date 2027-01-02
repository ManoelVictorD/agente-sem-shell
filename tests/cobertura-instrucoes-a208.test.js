// Cobertura de instrucoes (ESP-14, ISTQB CTFL v4.0, baseline A208).
// Inventario, modulo src/lib/politica.js, funcoes decidir e casaPadrao:
// casaPadrao com padrao vazio, curinga total, sufixo com espaco casando
// exato e com argumento, curinga colado, igualdade simples e nao casa.
// decidir com negar vencendo permitir, permitir, perguntar, padrao
// permitir, padrao negar, padrao perguntar, sem padrao com denylist,
// sem padrao com allowlist e politica vazia. Nivel aceito: toda
// instrucao das duas funcoes ao menos uma vez, nenhuma sobrando.
import { describe, it, expect } from 'vitest';
import { casaPadrao, decidir } from '../src/lib/politica.js';

const pol = (extra) => ({ deny: [], allow: [], ask: [], padrao: '', ...extra });

describe('cobertura de instrucoes da decisao de comando', () => {
  it('casaPadrao executa cada forma de padrao', () => {
    expect(casaPadrao('', 'ls')).toBe(false);
    expect(casaPadrao('*', 'qualquer coisa')).toBe(true);
    expect(casaPadrao('git status *', 'git status')).toBe(true);
    expect(casaPadrao('git status *', 'git status --short')).toBe(true);
    expect(casaPadrao('git status *', 'git stash')).toBe(false);
    expect(casaPadrao('npm te*', 'npm test')).toBe(true);
    expect(casaPadrao('ls', 'ls')).toBe(true);
    expect(casaPadrao('ls', 'ls -la')).toBe(false);
  });
  it('decidir executa cada destino', () => {
    expect(decidir(pol({ deny: ['rm *'], allow: ['rm *'] }), 'rm arquivo')).toBe('negar');
    expect(decidir(pol({ allow: ['ls'] }), 'ls')).toBe('permitir');
    expect(decidir(pol({ ask: ['git push *'] }), 'git push origem')).toBe('perguntar');
    expect(decidir(pol({ padrao: 'permitir' }), 'pwd')).toBe('permitir');
    expect(decidir(pol({ padrao: 'negar' }), 'pwd')).toBe('negar');
    expect(decidir(pol({ padrao: 'perguntar' }), 'pwd')).toBe('perguntar');
    expect(decidir(pol({ deny: ['rm *'] }), 'pwd')).toBe('permitir');
    expect(decidir(pol({ allow: ['ls'] }), 'pwd')).toBe('perguntar');
    expect(decidir(pol({}), 'pwd')).toBe('perguntar');
  });
});
