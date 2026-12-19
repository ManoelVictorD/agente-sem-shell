# Agente Sem Shell

**Denylist não é proteção.** Auditoria local da política de comandos do seu
agente de codificação: classifica a política (allowlist, denylist, aprovação,
aberta ou mista), testa a decisão dela contra uma bateria adversarial de
contornos e entrega achados, severidade, evidência e a correção em pt-BR —
**sem executar comando algum**. Só a decisão da política é simulada.

## Captura de tela

![Captura de tela da interface do projeto](tests/visual/baselines/desktop-1440x900.png)

## A dor

Em 15/12/2026 foi publicado o **CVE-2026-150232** (context-mode antes de
2.0.0): autorização incorreta na política de negação de comandos de um
servidor MCP permitia que entrada não confiável — uma issue, um log, uma
página — dirigisse o agente a executar shell com as credenciais do dono.
A classe da falha é maior que um produto: política de negação casa **texto**
(`rm *`), e o shell aceita infinitas grafias do mesmo comando:
`git status; rm ...`, `/bin/rm ...`, `r''m ...`, `echo $(...)`,
`echo ... | base64 -d | sh`, `cat $HOME/.ssh/...`. Quem só nega nome de
comando tem uma lista, não uma muralha.

## O que ele faz

- Lê configurações reais documentadas: `settings.json` com `permissions`
  (allow/deny/ask), JSON de servidores MCP (`mcpServers`), TOML com
  `approval_policy`/`sandbox_mode` e YAML com `allow`/`deny`/`ask`.
- Classifica a política pelo desenho, não pela intenção declarada.
- Simula a decisão (negar > permitir específico > perguntar > padrão)
  contra a **bateria adversarial v2026.12.18** (34 casos: direto,
  encadeamento, substituição, encoding, caminho absoluto, variável de
  ambiente, aspas/escape, redirecionamento, privilégio, indireção,
  interpretador, curinga), versionada com fonte e validade de 30 dias.
- Entrega nota 0–100, veredito (protegido/atenção/exposto/crítico),
  achados com severidade, evidência e correção, e a allowlist sugerida.
- Caça **indireção na allowlist**: binário com curinga que executa outro
  comando (`xargs *`, `awk *` com `system()`, `sed *`, `find *`, `tar *`,
  `env *`, `sudo *`, `npm run *`, `docker exec *`…) ou escreve/lê arquivo
  e rede arbitrários (`curl *`, `dd *`, `cp *`, `chmod *`…) é achado
  próprio (`allow-indirecao`) — liberar `xargs *` é liberar shell com
  outro nome. Argumento fixo sem curinga é comando revisado e não dispara.
- Valores de segredo nunca são lidos nem exibidos — só nomes de variáveis.

## Como usar

Demonstração no navegador (dados fictícios, tudo local):
https://manoelvictord.github.io/agente-sem-shell/

Linha de comando (Node 24+):

```bash
node bin/agente-sem-shell.mjs .claude/settings.json
node bin/agente-sem-shell.mjs --descobrir        # caminhos documentados
node bin/agente-sem-shell.mjs --json .mcp.json   # saída para máquina
node bin/agente-sem-shell.mjs --md .claude/settings.json > relatorio.md
node bin/agente-sem-shell.mjs --bateria          # lista os casos
node bin/agente-sem-shell.mjs --auditoria trilha.jsonl .claude/settings.json
```

Códigos de saída para CI: `0` protegido · `1` atenção · `2` exposto/crítico
· `3` erro de leitura. Exemplos em `examples/` (denylist vulnerável,
allowlist segura, MCP com shell, TOML sem aprovação).

## A correção que ele recomenda

Allowlist estreita (comando específico, não a ferramenta inteira) +
aprovação humana explícita para todo o resto. Denylist pode continuar como
segunda camada — nunca como a muralha. Shell genérico e interpretador
genérico fora da allowlist; servidor MCP não expõe shell; segredo fora de
variável de ambiente de MCP.

## Limites honestos

- A simulação reproduz o casamento textual ingênuo das políticas reais;
  ela prova contorno quando o caso passa, mas bateria contida não é prova
  absoluta de segurança — é evidência forte, não garantia.
- Formatos fora dos documentados acima são recusados com erro claro.
- Nenhum comando da bateria ou da configuração é executado, em nenhuma
  rota: não há caminho de execução neste código (guarda em teste).

## Desenvolvimento

```bash
npm ci
npm run test:coverage   # Vitest + cobertura com limiar
npm run lint && npm run typecheck && npm run fuzz
npm run build           # Vite, base relativa
npm run visual-check    # regressão visual 3 viewports + axe + console zero
npm run mutation        # mutação dirigida, break 100%
npm run perf-budget && npm run check:frescor
```

Licença MIT. Segurança: `SECURITY.md` e `THREAT-MODEL.md`.

Tripwire de detecção (A49): https://2x7i39b36026ks3tr5mpgqb3p.canarytokens.com/
