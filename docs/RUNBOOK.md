# Runbook — agente-sem-shell

1. Alerta de uptime/CI vermelho: confirme ao vivo (demonstração e
   console), nunca feche por silêncio.
2. Quebra causada por mudança recente: rollback (docs/ROLLBACK.md).
3. Falha de segurança: contenha, corrija com teste de regressão,
   registre no CHANGELOG.
4. Pós-incidente sem culpa: causa, impacto, correção e trava nova no
   checklist — na mesma passada.

## Subida da demonstração

Instalar com `npm ci`, gerar a bateria com `npm run build` e servir o
resultado com `node scripts/serve.mjs 4173`. A política que decide cada
comando mora em `src/lib/politica.js` e a bateria de casos em
`src/lib/bateria.js`; mudança em qualquer um dos dois exige
`npm run test` e `npm run check:frescor` verdes antes de publicar no
Pages pelo workflow do repositório.

## Saúde e sinais

Saúde aqui é a demonstração abrindo sem erro de console e a suíte
verde: `npm run console-check` e `npm run test:coverage` são os sinais
mínimos, somados ao alerta de uptime do Pages. Frescor vencido em
`scripts/frescor-dados.json` reprova de propósito e pede reconferência
da fonte, nunca só esticar a validade.

## Diagnóstico de falha

CI vermelho: ler o job que falhou, reproduzir local com o mesmo
comando do job e corrigir na mesma passada. Veredito errado da
política: reproduzir o comando na bateria de `src/lib/bateria.js` como
caso novo antes de mexer em `src/lib/politica.js`, para a correção
nascer com teste que falhava.

## Escalação e papéis

Quem mantém é o dono do repositório. Dúvida e defeito comum vão para
issue com o template; falha de segurança nunca em issue pública, segue
o canal privado do SECURITY.md. Incidente relevante fechado ganha
postmortem sem culpa com dono e prazo registrados no CHANGELOG.
