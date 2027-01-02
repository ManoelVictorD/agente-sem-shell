# SLO e recuperação — Agente Sem Shell

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Quando acionar uma pessoa (2026-12-26)

O risco deste produto é ensinar errado: se a página publicada cair ou
o avaliador passar a liberar comando que devia bloquear, de forma
reproduzível, aí sim há chamado, porque quem confia na denylist pode
abrir a porta que o produto promete fechar. O critério junta urgência
(página fora ou veredito invertido no ar), ação ao alcance (rollback
ou correção da política) e impacto visível para quem avalia comandos
de agente. Uptime falhando uma vez e se recuperando, link externo
lento ou ruído visual ficam na issue do monitoramento, sem escalar.
Alerta repetido da mesma causa já registrada também não chama.

## Modo degradado da auditoria, 2027-01-02

Gatilho: configuracao colada muito grande ou bateria de casos com
erro de leitura em parte das regras. Reducao: audita primeiro o
subconjunto de regras de negacao e indirecao, que e onde mora o
risco, e entrega relatorio parcial nomeando as regras nao avaliadas.
Limite aceito: nota parcial nunca e apresentada como nota final.
Sinalizacao: cabecalho do relatorio declara parcial e lista o que
ficou de fora. Exercicio: testes de politica vazia e de padrao
invalido cobrem o caminho; retorno ao completo ao colar a
configuracao inteira legivel. Sem laco de realimentacao: degradar
reduz trabalho por pedido, nao dispara nova auditoria automatica.
