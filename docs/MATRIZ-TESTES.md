# Matriz de testes e camadas

Ferramenta real com comando, nunca menção. N/A só por superfície inexistente.

| Camada | Ferramenta/comando | Estado |
|---|---|---|
| Unidade (parser, motor, bateria, relatório) | `npm run test` (Vitest) | verde, 26 testes (inclui regressão de escape do relatório, CodeQL #6) |
| Cobertura com limiar (ratchet medido) | `npm run test:coverage` — linhas 98,7 / funções 93,2 / branches 87,3 / statements 91,2; limiar 95/90/85/90, meta funções 95 | verde |
| Mutação dirigida com break | `npm run mutation` (semanal + dispatch) — 3 mutantes, break 100% | verde |
| Fuzz de entrada hostil | `npm run fuzz` — 2000 iterações, seed fixo | verde |
| Lint + tipos | `npm run lint`, `npm run typecheck` (tsc checkJs) | verde |
| Build | `npm run build` (Vite) | verde |
| Acessibilidade (axe) | `npm run axe-check` — 0 critical/serious nos 3 viewports | verde |
| Regressão visual | `npm run visual-check` — baselines 1440×900/768×1024/390×844 versionadas e olhadas | verde |
| Console silencioso | `scripts/console-check.mjs` + gate visual (console/pageerror zero) | verde |
| Performance budget | `npm run perf-budget` — bytes de src+index com teto medido +15% | verde |
| Frescor da bateria | `npm run check:frescor` + workflow semanal — validade 30 dias | verde |
| innerHTML seguro | guarda em `tests/elevacao-guard.test.js` (zero dinâmico) | verde |
| UI sem monolito | guarda ≤800 linhas (main.js ~150) | verde |
| Estados/dados extremos | `tests/estados-ui.test.js` (carregando/erro/vazio/protegido/exposto) | verde |
| Segurança CI | CodeQL, Semgrep, Trivy, Gitleaks, TruffleHog, Scorecard, zizmor, dependency-review, SBOM, socket, ZAP, uptime | workflows |
| Canário A49 | `canary-trava.yml` confere URL https em README+THREAT-MODEL | ver THREAT-MODEL |
| E2E fluxo crítico | console-check executa exemplos e erro no navegador real | verde |
| Contrato CLI | exemplos versionados com veredito e código de saída em teste | verde |
| Metamórfico | invariante do fuzz: aberta nunca é protegida; resumo sempre fecha | verde |
| Back-end/banco/container/mobile nativo/HIL | — | N/A: superfície inexistente (CLI + site estático local) |
