import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const css = readFileSync('src/styles.css', 'utf8');
const main = readFileSync('src/main.js', 'utf8');
describe('personalidade cela/cofre de terminal', () => {
  it('chumbo quente, vermelho sinal e grade de barras; sem paleta Armadaine', () => {
    expect(css).toContain('--fundo:#141210');
    expect(css).toContain('--sinal:#ff4a3d');
    expect(css).toContain('repeating-linear-gradient');
    expect(main).toContain('Cela de terminal');
    expect(css.toLowerCase()).not.toContain('#0a1628');
    expect(css.toLowerCase()).not.toContain('#00d4b8');
    expect(css.toLowerCase()).not.toContain('#ffb020');
  });
  it('nenhum caminho de execução de comando em src/bin', () => {
    for (const f of ['src/main.js', 'src/lib/politica.js', 'src/lib/bateria.js', 'bin/agente-sem-shell.mjs']) {
      const codigo = readFileSync(f, 'utf8');
      expect(codigo, f).not.toMatch(/child_process|execSync|spawnSync|\beval\s*\(/);
    }
  });
});
