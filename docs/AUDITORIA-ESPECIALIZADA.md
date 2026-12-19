# Auditoria especializada — AUD-01 a AUD-09

Vereditos de nascimento (18/12/2026), amarrados ao HEAD publicado;
push novo invalida o veredito afetado e exige re-QA. Reprovar corrige
na mesma passada até PASSA.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Cela/cofre de terminal (chumbo quente, vermelho sinal, grade de barras, carimbo) — diferente da identidade do lote anterior e sem paleta Armadaine; tokens + `docs/DESIGN.md`; teste de personalidade |
| AUD-02 Layout visual | PASSA | Screenshots 1440×900/768×1024/390×844 olhados: zero sobreposição/corte/overflow; baselines versionadas |
| AUD-03 UX/navegação | PASSA | Tarefa principal (colar → auditar → corrigir → baixar) executada nos 3 viewports e no console-check; exemplos de um clique |
| AUD-04 Acessibilidade/performance | PASSA | Axe 0 critical/serious nos 3 viewports; foco visível, alvos ≥44px, cor nunca sozinha; budget de bytes verde |
| AUD-05 Front-end | PASSA | Estado único de relatório, render só textContent, console zero provado, UI sem monolito |
| AUD-06 Back-end/API/dados/segurança | PASSA | Re-QA 18/12/2026 (auditoria recorrente): sem servidor/contas/banco — superfície de dados real é exemplos versionados + bateria + CLI local somente leitura; parser com limites 1 MB/500 regras/profundidade 30 e recusa `__proto__`, segredo de MCP só pelo nome (valor nunca sai, teste), nenhum caminho de execução (fuzz 2000 iterações sem execução, `npm run fuzz`), relatório Markdown com escape completo barra-antes-do-pipe corrigido do alerta CodeQL #6 com regressão em `tests/politica.test.js`; suíte adversária `npm test` 26/26 verde nesta passada |
| AUD-07 Full-stack | PASSA | Mesmo núcleo puro na CLI e na demo; exemplos versionados com veredito idêntico nos dois |
| AUD-08 Arsenal/referências | PASSA | Tabela referência→decisão→evidência em `docs/ARSENAL-2026-12-18.md` |
| AUD-09 Cético independente | PASSA | Tentativas de desprovar em `docs/TESTE-ADVERSARIO.md`: payload vira texto, aberta nunca protegida, segredo não sai, bateria é texto inerte |

## Matriz de cobertura das auditorias (A108)
Contemplado: baseline A1–A110 conforme superfície (N/A só sem superfície:
back-end, banco, container, ML, domínio próprio). Não contemplado: nenhum
item aplicável. Inserido agora: bateria adversarial como dado versionado
com frescor; guarda anti-execução em teste. Cadeia referência→decisão→
evidência no documento de arsenal.

## Passada cética independente — 18/12/2026 05:30 (-03)

Auditor diferente do construtor, sem herdar veredito, sobre o HEAD
`0a1afca` e a demo ao vivo (bytes frescos baixados de
manoelvictord.github.io; build local reproduz os mesmos hashes de asset
do ar: `index-DeSEr00j.js`/`index-CkeMIG9G.css`). Screenshots frescos
1440/768/390 olhados com rubrica (sobreposição, fora de card, corte,
overflow, colisão, alinhamento, contraste, identidade): nenhum achado;
cela de terminal escura com grade de barras e carimbo, sem gêmeo com o
funil claro do outro repo da frente nem padrão genérico. Console zero
(erros+avisos) nos 3 viewports, axe 0 violações em navegador real e no
gate `visual-check` (0 pixels de diff nas baselines), overflow
horizontal zero (scrollWidth = clientWidth). Refutações tentadas:
config `Bash(*)` colada e auditada na demo (laudo reage, nada executa);
grep de `eval`/`Function`/`child_process`/`spawn`/`innerHTML` em
`src/`+`bin/` sem caminho de execução; suíte completa local 26/26.
AUD-06: sem servidor/contas — superfície é parser local + CLI somente
leitura (limites e recusa de `__proto__` já testados). AUD-07: mesmo
núcleo CLI/demo. AUD-08: elos de `docs/ARSENAL-2026-12-18.md`
conferidos contra o código. Vereditos AUD-01..09: PASSA (todos),
nenhum defeito encontrado nesta passada; este registro é a única
mudança do commit.

## Revisão visual — baselines atualizadas (ESP-11, 18/12/2026)

A bateria ganhou 4 casos de indireção (total 34) e a página cresceu
(desktop 1440×6450 → 1440×7021; tablet/mobile idem): gate visual
reprovou por tamanho, como desenhado. Capturas novas revisadas
visualmente (topo desktop conferido: hierarquia, cards e laudo sem
sobreposição/corte, total "de 34" correto; axe 0 critical/serious nos
3 viewports, overflow zero, console zero) e baselines atualizadas nos
3 viewports nesta mesma passada.

## Fechamento auditoria recorrente 04:40 — 2026-12-19 (race de sistema de arquivos)

HEAD base auditado (remoto, relido antes deste commit): `9ed12e5cb600cbcf4efdd6bff97ff71557db06ed`.
Achado: alertas CodeQL #7 (`scripts/format-check.mjs:10`) e #9 (`scripts/adversarial-ia-check.mjs:10`), regra `js/file-system-race` (CWE-367): o código conferia `statSync(caminho)` e depois lia
`readFileSync(caminho)`, janela TOCTOU entre conferir e ler.
Correção em `scripts/format-check.mjs`, `scripts/adversarial-ia-check.mjs` e, pelo mesmo padrão, `scripts/lint-real.mjs`: travessia com `readdirSync`/`withFileTypes` e
leitura por descritor, `openSync` uma única vez, `fstatSync(fd)` para
confirmar arquivo regular e `readFileSync(fd, 'utf8')`, com `closeSync(fd)`
em `finally` e `O_NONBLOCK` para não travar em FIFO/dispositivo. Nenhum
`statSync`/`existsSync` por caminho antes da leitura; nenhum gate,
detector ou budget enfraquecido; alerta não dispensado.
Regressão real em `tests/race-format-check.test.js`: árvore limpa aprovada inclusive via link
simbólico, espaço no fim de linha reprovado, arquivo sem quebra final
reprovado e guarda de fonte (descritor presente, stat/exists por caminho
ausente) nos scripts corrigidos.
Evidência local nesta passada: suíte `npm test` 39/39 verde;
format-check (80 arquivos), lint-real (26 arquivos), typecheck e adversarial-ia-check verdes. Superfície visual/produto não alterada (só scripts de
verificação, teste e esta documentação), evidência visual anterior segue
válida para AUD-01..05.

| Auditor | Veredito | Evidência 2026-12-19 |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Superfície visual intacta nesta passada; identidade e evidência anteriores preservadas |
| AUD-02 Layout visual | PASSA | Nenhum arquivo de interface alterado; baselines e capturas anteriores preservadas |
| AUD-03 UX/navegação | PASSA | Fluxo do produto intacto; suíte completa 39/39 verde |
| AUD-04 Acessibilidade/performance | PASSA | Sem mudança de interface ou de budget; gates do repo verdes nesta passada |
| AUD-05 Front-end | PASSA | Sem mudança de front-end; lint e typecheck verdes nesta passada |
| AUD-06 Back-end/API/dados/segurança | PASSA | Race CWE-367 corrigida por leitura via descritor; regressão em `tests/race-format-check.test.js`; suíte 39/39 |
| AUD-07 Full-stack | PASSA | Contrato e fluxo intactos; suíte completa 39/39 verde |
| AUD-08 Arsenal/referências | PASSA | Recomendação CodeQL/CWE-367 (descritor em vez de caminho) aplicada e travada por teste |
| AUD-09 Cético independente | PASSA | Tentativa de refutação: gate continua reprovando espaço final e falta de quebra final (testes negativos verdes); nenhum stat/exists por caminho restou nos scripts corrigidos |
