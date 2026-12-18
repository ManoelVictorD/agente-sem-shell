# Segurança — Agente Sem Shell

## Relatar vulnerabilidade
Use o relato privado do GitHub (Security → Report a vulnerability) neste
repositório. Não abra issue pública com detalhe explorável. Resposta em
até 7 dias; correção com teste de regressão antes do anúncio.

## Princípios
- Nenhum comando da bateria ou da configuração auditada é executado.
- Valores de segredo da configuração nunca são lidos para a saída —
  apenas nomes de variáveis de ambiente.
- Processamento 100% local (CLI e demonstração); nada é enviado.
- Dependências só de desenvolvimento, fixadas e auditadas no CI.

Contato: victorduarterabelo@gmail.com · `public/.well-known/security.txt`
