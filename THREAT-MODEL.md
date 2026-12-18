# Modelo de ameaças — Agente Sem Shell

## Ativo e fronteira
A ferramenta lê configuração de agente (texto não confiável: pode vir de
repo clonado, issue ou página) e simula a decisão da política. O ativo é
a máquina do dono do agente; a fronteira é: **nada do texto auditado é
executado, avaliado ou enviado**. A demonstração roda no navegador com
CSP restritiva e `connect-src 'none'`; a CLI só lê arquivos indicados.

## Ameaças tratadas
| Ameaça | Controle | Evidência |
|---|---|---|
| Entrada não confiável dirigindo shell do agente (classe CVE-2026-150232) | O produto em si: classifica denylist como insuficiente e prova contorno pela bateria simulada | `src/lib/bateria.js`, testes de contorno |
| Configuração hostil quebrando o parser (DoS, profundidade, `__proto__`) | Limites de 1 MB, 500 regras, profundidade 30; recusa `__proto__` | `lerConfiguracao`, fuzz 2000 iterações |
| Payload HTML na configuração virando marcação | Render só com `textContent`/`createElement`; zero innerHTML dinâmico com guarda em teste | `tests/elevacao-guard.test.js` |
| Vazamento de segredo da configuração no relatório | Só nomes de variáveis são coletados; valores nunca entram na política | teste MCP sem valor |
| Bateria desatualizada virando falsa segurança | Versão + fonte + validade de 30 dias; workflow de frescor falha vencida | `scripts/check-frescor.mjs` |
| Servidor local de medição exposto/TOCTOU | Loopback, trava Host/Origin, leitura por descritor sem stat prévio | `scripts/serve.mjs`, `scripts/visual-check.mjs` |
| Supply chain (dependências, Actions) | Lockfile, Actions por SHA + actions.lock, Dependabot, CodeQL, TruffleHog, Scorecard, zizmor, dependency-review | `.github/workflows/` |
| Clique/acesso indevido ao repositório (detecção) | Canário A49 abaixo | canary-trava |

## N/A por superfície inexistente
Sem back-end, contas, banco, container, modelo de ML ou dados de usuário:
autenticação, RLS, criptografia em repouso e trilhas de servidor são N/A
por superfície inexistente. A trilha opcional da CLI grava só hash e
veredito, nunca o conteúdo da configuração.

## Cobertura por catálogo (A57–A64)

- **A57 catálogo de ameaças:** superfície = CLI local somente leitura +
  demonstração estática no navegador, sem servidor, contas, banco ou
  pagamento; a entrada é configuração de agente não confiável. Linhas
  aplicáveis na tabela "Ameaças tratadas" acima; linhas de
  servidor/API/banco = N/A por superfície inexistente. Cobertura
  absoluta não é declarada; gap nomeado vira correção na mesma passada.
- **A58 ASVS:** L1 aplicável a ferramenta local/estática sem
  autenticação nem dado sensível em trânsito (validação de entrada,
  limites do parser, saída escapada — relatório Markdown escapa barra
  invertida antes do pipe, regressão do alerta CodeQL #6 em teste);
  L2/L3 = N/A por superfície inexistente (sem sessão, conta ou servidor).
- **A59 LLM/agente/MCP:** aplicável e é o núcleo do produto — a
  ferramenta audita a política de comandos de agentes de codificação e
  servidores MCP (allowlist/denylist/aprovação, MCP com shell, segredo
  em env só pelo nome) simulando a decisão sem executar comando algum;
  nenhum modelo de IA decide o veredito, que é regra determinística
  auditável (`src/lib/politica.js`, bateria versionada em
  `src/lib/bateria.js` com validade de 30 dias e workflow de frescor).
- **A60 KEV ∩ inventário:** SBOM CycloneDX gerado no CI
  (`npm sbom --sbom-format cyclonedx`), Dependabot, Trivy (CRITICAL/HIGH
  bloqueiam) e `npm audit` cobrem o inventário de dependências;
  cruzamento diário com o feed KEV é rotina da conta.
- **A61 SLSA/proveniência:** sem release binária pública (site estático
  via Pages a partir do commit; CLI roda do código-fonte); SBOM como
  artefato do CI e Actions pinadas por SHA com `actions.lock`.
  Proveniência de release = N/A enquanto não houver release.
- **A62 cloud/K8s/IoT/mobile/desktop:** N/A — só CLI local e web
  estática; nenhuma superfície cloud, container, embarcada ou nativa.
- **A63 humano:** pessoa sob pressão colando configuração de agente sem
  revisar — a ferramenta nunca pede senha nem executa o que audita,
  explica o achado e a correção em pt-BR e entrega allowlist estreita
  + aprovação humana como correção; contato em SECURITY.md e
  `security.txt`. Engenharia social contra o mantenedor está no plano
  de incidentes (`docs/INCIDENT-RESPONSE.md`).
- **A64 detecção/resposta exercitada:** `docs/INCIDENT-RESPONSE.md`
  (contenção, evidência, regressão, comunicação); uptime horário abre
  issue; canário A49 plantado em 18/12/2026, com trava; o cenário
  exercitado número 1 é configuração hostil tentando virar execução —
  coberto por fuzz de 2000 iterações e pela bateria adversarial
  simulada, nunca executada.

## Matriz de testes por camada (A65)

Matriz completa com ferramenta real e comando por camada em
`docs/MATRIZ-TESTES.md`. Resumo do que roda de verdade: unidade
(Vitest, `npm run test`, 26 testes incluindo regressão de escape do
relatório), cobertura com limiar ratchet (`npm run test:coverage`),
mutação dirigida com break (`npm run mutation`), fuzz de entrada
hostil 2000 iterações seed fixo (`npm run fuzz`), lint + tipos
(`npm run lint`, `npm run typecheck`), build Vite, axe 0
critical/serious e regressão visual nos 3 viewports
(`npm run axe-check`, `npm run visual-check`), console silencioso,
budget de performance, frescor da bateria, guardas anti-innerHTML e
anti-monolito, estados extremos da UI, contrato da CLI com exemplos
versionados e metamórfico no fuzz (aberta nunca é protegida).
Back-end/banco/container/mobile nativo/HIL = N/A por superfície
inexistente (CLI local + site estático). Nenhum GAP de camada
aplicável aberto nesta data; camada nova que surgir entra na matriz
com ferramenta real na mesma passada.

## Canário A49
Tripwire de detecção plantado em 18/12/2026 (canarytokens.org, sem navegador): https://2x7i39b36026ks3tr5mpgqb3p.canarytokens.com/ — qualquer acesso a essa URL alerta o dono. Não acesse para testar.
