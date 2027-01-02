# Especialistas por disciplina — ESP-01 a ESP-21

Veredito de nascimento (18/12/2026), amarrado ao HEAD publicado.
N/A só por superfície inexistente, com motivo.

| ESP | Disciplina | Veredito |
|---|---|---|
| ESP-01 | Produto | PASSA — dor real (CVE-2026-150232), correção acionável |
| ESP-02 | Arquitetura | PASSA — núcleo puro compartilhado CLI/demo |
| ESP-03 | UX/UI | PASSA — identidade cela/cofre, tarefa de um clique |
| ESP-04 | Front-end | PASSA — textContent, console zero, sem monolito |
| ESP-05 | Back-end/API | N/A — sem servidor |
| ESP-06 | Dados/BI | N/A — sem dados de usuário; bateria é dado versionado com frescor |
| ESP-07 | Mobile | PASSA — responsivo 390×844 provado |
| ESP-08 | Desktop | PASSA — CLI multiplataforma Node 24 |
| ESP-09 | IoT/embarcado | N/A — sem hardware |
| ESP-10 | Cloud/DevOps/SRE | PASSA — Pages + workflows com permissões mínimas |
| ESP-11 | Segurança ofensiva | PASSA — bateria de contornos é o produto, simulada |
| ESP-12 | Segurança defensiva/AppSec | PASSA — CSP, parser com limites, sem execução |
| ESP-13 | LGPD/governança de IA | PASSA — local, sem coleta, segredo não lido |
| ESP-14 | QA/testes | PASSA — matriz completa com ferramenta real |
| ESP-15 | Performance | PASSA — budget de bytes que reprova |
| ESP-16 | Acessibilidade | PASSA — axe + foco + contraste AA |
| ESP-17 | Código limpo | PASSA — lint/tipos, módulos por responsabilidade |
| ESP-18 | Docs/DX | PASSA — README com uso real, exemplos executáveis |
| ESP-19 | Release/supply chain | PASSA — lockfile, SHA+actions.lock, SBOM, Scorecard |
| ESP-20 | Observabilidade | PASSA — trilha por hash opcional, uptime, ZAP |
| ESP-21 | ML/IA | PASSA — audita agente de IA; sem modelo próprio (N/A de modelo) |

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

## ESP-16 Acessibilidade: cores forçadas (2026-12-22)

- Veredito: PASSA. Suporte real a `@media (forced-colors: active)` em
  `elevacao-a11y.css`, folha que a interface já carrega, sem redesenho e sem tocar
  na identidade fora desse modo.
- Critério: borda em `CanvasText`, fundo `Canvas`, link `LinkText`,
  botão `ButtonFace`/`ButtonText`, campo `Field`/`FieldText`, foco
  `:focus-visible` com contorno de 3px em `Highlight`, estado atual e
  selecionado com contorno `Highlight`, desabilitado em `GrayText`,
  selo/status/alerta com borda própria para nenhuma informação depender
  só de cor de fundo, e `canvas`/`svg`/`img` com
  `forced-color-adjust: auto`. Nenhum `forced-color-adjust: none`: a
  paleta escolhida pela pessoa nunca é anulada.
- Gate executável: `tests/forced-colors-esp16.test.js` cobra a media query, o foco visível em
  `Highlight`, as cores do sistema e a ligação da folha na página, na
  suíte de testes que o CI já executa. Remover o bloco reprova o CI.
- Prova de render: Chromium headless local com emulação
  `forced-colors: active` via CDP sobre a página real do repositório,
  com `matchMedia` ativo e estilos computados conferidos; números e
  HEAD final no relatório da passada de 2026-12-22 16:30, frente B.

## ESP-17 Código limpo: knip como gate (2026-12-23)

- Veredito: PASSA. Código morto e dependência sem uso viraram gate
  executável: knip 6.57.0 fixado em devDependencies, configuração em
  `knip.json` com as entradas reais do projeto, script `npm run knip` e
  passo próprio no CI (`.github/workflows/ci.yml`) que reprova em
  qualquer achado. Gate rodado localmente com dependências instaladas
  antes do commit.
- Achados da primeira rodada e destino de cada um: 1 dependência apontada, axe-core, carregada fora de import em scripts/visual-check.mjs, exceção nomeada em ignoreDependencies. 3 exports mortos: CATEGORIAS em src/lib/bateria.js sem nenhum uso, declaração removida; LIMITES e regraDeIndirecao em src/lib/politica.js com uso interno mantido e export removido.
- Exceção nomeada na configuração, quando existe, é só para dependência
  carregada fora de import (leitura do arquivo em `node_modules` ou
  `requireTools`), uso real que o knip não enxerga. Nenhum achado foi
  silenciado sem justificativa e o gate não foi enfraquecido.

## ESP-20, runbook no detector endurecido (2026-12-23)

Veredito: aprovado após correção. O `docs/RUNBOOK.md` foi completado
na passada especialistas ESP-15 a ESP-21 de 2026-12-23 com os cinco
temas de operação, subida, saúde, diagnóstico, rollback e escalação,
com comandos e caminhos reais desta stack, preservando o conteúdo
válido anterior. Verificação local pela função `runbook_operacao_ok`
do detector endurecido antes do push, sem tema faltante.

## ESP-15 a ESP-21, vereditos de 2026-12-26

Denylist não é proteção, diz o título; a passada conferiu se o resto
da casa sustenta a mesma honestidade.

- ESP-15: N/A nomeado. A página avalia comandos em texto e não exibe
  imagem de conteúdo; ícones e capturas do manifesto ficam fora do
  fluxo de leitura. Sem imagem, srcset não se aplica.
- ESP-16: PASSA. Título único e direto, nomeando o produto e a tese;
  página única, sem troca de vista com endereço próprio.
- ESP-17: PASSA com correção. A varredura achou o registro do service
  worker falhando em silêncio; o catch agora declara que o avaliador
  roda sem cache offline. Nenhum outro bloco vazio restou, e os que
  restam justificam a decisão em comentário.
- ESP-18: PASSA com correção. `.env.example` novo documenta os
  caminhos de navegador dos scripts e o CI da plataforma; o
  avaliador em si não lê ambiente nenhum.
- ESP-19: PASSA. Dependency review presente no ci.yml, restrito a
  pull request, action por SHA completo registrada no actions.lock,
  reprovando vulnerabilidade alta ou crítica em dependência mexida.
- ESP-20: PASSA com correção. O SLO ganhou o critério de chamado
  amarrado ao risco do produto: veredito invertido no ar, liberando
  comando que devia bloquear, é o que aciona uma pessoa.
- ESP-21: N/A nomeado. Não há modelo nem treino; a política de
  comandos é regra determinística auditável, sem inferência.

## Rotacao de especialistas de 2027-01-02, itens novos da A208

Ponto de partida verificado: HEAD 9716556f9c30cc49d6d184a7bd3cea626877bc06. O auditor de politica de
comandos foi conferido regra a regra, da allowlist ao codigo de saida
que o CI consome.

- Desktop, ESP-08: N/A nomeado. O produto roda como pagina e como
  CLI de auditoria; nao existe casca Electron baixando arquivo por
  sessao de navegador embutido.
- Embarcado, ESP-09: N/A nomeado. Nenhum dispositivo e provisionado
  aqui; o objeto auditado e texto de configuracao de agente.
- Confiabilidade, ESP-10: PASSA. `docs/SLO.md` ganhou a degradacao
  graciosa da demonstracao: bateria parcial sinalizada quando a
  configuracao colada e grande demais para auditar inteira de uma vez.
- Ofensiva, ESP-11: N/A nomeado. Quem usa nao faz login; sem cookie
  de sessao emitido antes de autenticar, fixacao de sessao nao tem
  onde acontecer.
- Defensiva, ESP-12: PASSA. O reaproveitamento de Vite, Vitest e
  axe-core, todos so de desenvolvimento, esta registrado em
  `docs/REUSO-SOFTWARE.md` com procedencia e revisao de conformidade.
- Privacidade, ESP-13: N/A nomeado. A politica colada e analisada no
  aparelho de quem cola; nenhum controlador trata dado pessoal de
  terceiro neste fluxo.
- Qualidade, ESP-14: PASSA. Cobertura de instrucoes de `decidir` e
  `casaPadrao` em teste executavel novo, inventario no cabecalho.
