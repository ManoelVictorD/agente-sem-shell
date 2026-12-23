# Operação do agente-sem-shell

Este serviço audita a política de comandos de um agente de codificação
sem executar comando algum: ele classifica a política e simula a decisão
contra contornos adversariais. Operar aqui é manter essa simulação fiel,
porque um veredito frouxo libera shell com a credencial do dono.

## Como subir a demonstração

Rode `npm ci` para travar as dependências do lockfile, depois
`npm run build` e sirva o resultado com `node scripts/serve.mjs 4173`.
A decisão mora em `src/lib/politica.js`; os casos que tentam furar a
política ficam em `src/lib/bateria.js`. Tocou num dos dois, a publicação
no Pages só sai com `npm run test` e `npm run check:frescor` verdes.

## Sinais de saúde

Saúde, neste repo, é a página abrindo sem erro de console e a bateria
reprovando o que deve reprovar. Os termômetros são
`npm run console-check` e `npm run test:coverage`, mais o alerta de
uptime do Pages. Quando o frescor de `scripts/frescor-dados.json`
vence, o CI reprova de propósito: reconfira a fonte do caso citado
antes de mexer na validade, nunca o contrário.

## Diagnóstico quando algo quebra

CI vermelho se lê pelo job que falhou, reproduzindo o mesmo comando
na máquina local. Sintoma mais grave: um contorno que a política
deveria barrar aparece como permitido. Nesse caso, o comando exato
entra primeiro como caso novo em `src/lib/bateria.js`, falhando, e só
então `src/lib/politica.js` muda, para a correção nascer com prova.
Alerta de uptime sem queda confirmada não fecha incidente: abra a
demonstração e olhe o console como visitante.

## Rollback

Quebra vinda de mudança recente volta pelo procedimento de
`docs/ROLLBACK.md`: reverta o commit, republique o Pages e rode a
bateria inteira no estado restaurado. Como nada aqui executa comando
nem guarda dado de usuário, o retorno não toca estado externo. Causa,
impacto e a trava nova entram no CHANGELOG na mesma passada.

## Escalação e contato

O mantenedor é o dono do repositório. Dúvida sobre classificação de
política e defeito comum abrem issue com o template, trazendo o comando
que gerou o veredito errado. Contorno novo que fura a política é falha
de segurança: nada de issue pública, o relato vai pelo canal privado
descrito no SECURITY.md. Incidente relevante, depois de fechado, ganha
postmortem sem culpa, com dono e prazo, registrado no CHANGELOG.
