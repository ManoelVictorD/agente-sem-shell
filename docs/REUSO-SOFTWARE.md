# Software reaproveitado com criterio, ESP-12, 2027-01-02

HEAD base: 9716556f9c30cc49d6d184a7bd3cea626877bc06. Registro PW.4 do que veio de terceiro e do que
ficou proprio de proposito.

Terceiros em uso: Vite, Vitest, axe-core, jsdom, knip, pixelmatch,
playwright-core, pngjs e TypeScript, todos ferramentas de
desenvolvimento fixadas em lockfile; nenhum deles decide se um
comando e permitido. A decisao de politica, a bateria adversarial e a
deteccao de indirecao sao codigo proprio testado, porque nao existe
biblioteca consagrada que conheca a allowlist do agente auditado.
Runtime: zero dependencia. Procedencia por SBOM no CI, Dependabot e
revisao de dependencia com corte em severidade alta. Configuracao
segura como codigo: lockfile e actions por SHA. Componente recusado:
parser de shell de terceiro para classificar comando, que traria
superficie maior que a regra deterministica atual. Conferencia:
2027-01-02. Reavaliar se a CLI passar a executar comando, o que hoje
ela nunca faz.
