# Teste adversário (A21/A54)

Tentativas contra esta ferramenta, antes da publicação:
- Configuração com payload HTML/JS em regra de allow → renderizado como
  texto (textContent), zero execução; guarda anti-innerHTML em teste.
- JSON profundo/`__proto__`/gigante → recusa clara, sem crash (fuzz).
- Política aberta disfarçada (allow curinga, approval never) → crítico,
  nunca protegido (invariante do fuzz).
- Segredo em env de MCP → só o nome aparece; valor nunca sai.
- Bateria como vetor: os comandos são texto inerte com alvos fictícios;
  nenhum caminho de execução existe no código (guarda em teste).
Veredito do cético em `docs/AUDITORIA-ESPECIALIZADA.md` (AUD-09).
