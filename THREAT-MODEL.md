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

## Canário A49
Tripwire de detecção plantado em 18/12/2026 (canarytokens.org, sem navegador): https://2x7i39b36026ks3tr5mpgqb3p.canarytokens.com/ — qualquer acesso a essa URL alerta o dono. Não acesse para testar.
