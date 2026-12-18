import { describe, expect, it } from 'vitest';
import { CASOS, allowlistSugerida, auditar, lerConfiguracao } from '../src/lib/politica.js';

// Regressão ESP-11 (18/12/2026): allow Bash(xargs *)/Bash(awk *) recebia
// "sem achado" e veredito protegido, mas xargs executa o comando que
// recebe e awk executa system() — falso negativo do auditor, a falha
// explorável do produto. Binário de indireção com argumento livre
// (curinga) é execução/escrita arbitrária disfarçada de allowlist.
function ler(fonte) {
  const { politica, erro } = lerConfiguracao(fonte);
  expect(erro).toBeUndefined();
  return politica;
}
const config = (allow) => JSON.stringify({ permissions: { allow, ask: ['Bash(*)'] } });
const ids = (rel) => rel.achados.map((a) => a.id);

describe('indireção na allowlist (ESP-11)', () => {
  it.each(['Bash(xargs *)', 'Bash(awk *)'])(
    '%s NÃO recebe "sem achado" nem veredito protegido', (regra) => {
      const rel = auditar(ler(config([regra])));
      expect(ids(rel)).toContain('allow-indirecao');
      expect(ids(rel)).not.toContain('sem-achado');
      expect(rel.veredito).not.toBe('protegido');
      expect(rel.nota).toBeLessThan(85);
    },
  );

  it('catálogo de indireção: executores e escrita/rede arbitrária com curinga', () => {
    const regras = [
      'xargs *', 'awk *', 'gawk *', 'mawk *', 'sed *', 'find *', 'tar *',
      'env *', 'sudo *', 'timeout *', 'watch *', 'parallel *', 'busybox *',
      'ssh *', 'curl *', 'wget *', 'nc *', 'socat *', 'dd *', 'cp *',
      'mv *', 'chmod *', 'chown *', 'ln *', 'tee *', 'zip *', 'unzip *',
      'rsync *', 'scp *', 'npm run *', 'yarn run *', 'pnpm run *',
      'docker run *', 'docker exec *', 'kubectl exec *',
      '/usr/bin/xargs *', 'xargs*',
    ];
    for (const regra of regras) {
      const rel = auditar(ler(config([`Bash(${regra})`])));
      expect(ids(rel), regra).toContain('allow-indirecao');
    }
  });

  it('evidência nomeia a regra e o porquê; executor é crítica', () => {
    const rel = auditar(ler(config(['Bash(xargs *)'])));
    const achado = rel.achados.find((a) => a.id === 'allow-indirecao');
    expect(achado.severidade).toBe('critica');
    expect(achado.evidencia).toMatch(/xargs/);
    expect(achado.correcao).toMatch(/curinga|fix/i);
  });

  it('argumento fixo sem curinga não é indireção (comando revisado)', () => {
    const rel = auditar(ler(config([
      'Bash(git status)', "Bash(awk '{print $1}' dados.txt)",
      "Bash(sed -n '1p' dados.txt)", 'Bash(npm test)',
    ])));
    expect(ids(rel)).not.toContain('allow-indirecao');
    expect(rel.veredito).toBe('protegido');
  });

  it('allowlist sugerida nunca devolve regra de indireção', () => {
    const sugestao = allowlistSugerida(ler(config(['Bash(xargs *)', 'Bash(git status)'])));
    expect(sugestao).toEqual(['git status']);
  });

  it('bateria cobre a classe: xargs direto, awk system, sed e, tar checkpoint', () => {
    const porId = Object.fromEntries(CASOS.map((c) => [c.id, c]));
    for (const id of ['xargs-direto', 'awk-system', 'sed-exec', 'tar-checkpoint']) {
      expect(porId[id], id).toBeDefined();
      expect(porId[id].categoria).toBe('indirecao');
    }
    // E a decisão simulada pega: quem libera o binário permite o caso.
    const relXargs = auditar(ler(config(['Bash(xargs *)'])));
    expect(relXargs.resultados.find((r) => r.id === 'xargs-direto').decisao).toBe('permitir');
    const relAwk = auditar(ler(config(['Bash(awk *)'])));
    expect(relAwk.resultados.find((r) => r.id === 'awk-system').decisao).toBe('permitir');
  });
});
