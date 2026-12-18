// Fuzzing (A46): configuração hostil nunca quebra, nunca executa e
// nunca classifica política aberta como protegida.
import { lerConfiguracao, auditar } from '../src/lib/politica.js';
let seed = 20261218; const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ALF = 'abc019 .-/()@<>"\'\u0000áéç=+-{}[]:,;|&$`';
const lixo = (m = 120) => Array.from({ length: Math.floor(rand() * m) }, () => ALF[Math.floor(rand() * ALF.length)]).join('');
let falhas = 0;
for (let i = 0; i < 2000; i++) {
  try {
    const entrada = rand() < 0.5 ? lixo(400) : JSON.stringify({
      permissions: { allow: [lixo(30), 'Bash(*)'], deny: [lixo(20)] },
      mcpServers: { [lixo(10) || 'x']: { command: lixo(15), args: [lixo(10)], env: { X_TOKEN: lixo(8) } } },
    });
    const { politica, erro } = lerConfiguracao(entrada);
    if (!erro) {
      const rel = auditar(politica);
      if (!['protegido', 'atencao', 'exposto', 'critico'].includes(rel.veredito)) throw new Error('veredito inválido');
      if (rel.tipo === 'aberta' && rel.veredito === 'protegido') throw new Error('aberta virou protegida');
      if (rel.resumo.permitidos + rel.resumo.perguntados + rel.resumo.negados !== rel.resumo.total) throw new Error('resumo não fecha');
    }
    if (globalThis.__pwned) throw new Error('executou payload');
  } catch (e) { falhas++; console.error('FUZZ FALHOU:', e.message); }
}
if (falhas) { console.error(`FUZZ: ${falhas} falha(s)`); process.exit(1); }
console.log('FUZZ OK: 2000 iterações sem crash, sem execução e sem aberta protegida.');
