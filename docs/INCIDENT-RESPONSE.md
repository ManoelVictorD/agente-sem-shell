# Resposta a incidente

1. Contenção: se a ferramenta vazar segredo ou executar algo (não deve),
   retire a demonstração do ar (Pages) e marque a release como comprometida.
2. Evidência: preserve logs de CI e o HEAD afetado; não reescreva histórico.
3. Correção: teste de regressão que reproduz, correção mínima, CI verde,
   nova versão com changelog.
4. Comunicação: aviso no README e relato privado respondido em até 7 dias.
5. Pós-incidente: classe de falha e detector novos na mesma passada.
