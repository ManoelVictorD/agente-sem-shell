# Changelog

## 1.0.1 — 2026-12-18 (especialista segurança ofensiva, ESP-11)
- Correção de falso negativo: `allow: ["Bash(xargs *)"]` e
  `["Bash(awk *)"]` recebiam "sem achado"/protegido, mas xargs executa
  o comando que recebe e awk executa `system()`. Nova classe
  `allow-indirecao` (crítica para executores, alta para escrita/rede
  arbitrária) com catálogo de binários de indireção — xargs, awk/
  gawk/mawk, sed, find, tar, env, sudo, timeout, watch, parallel,
  busybox, ssh, `npm/yarn/pnpm/bun run *`, `docker run/exec *`,
  `kubectl exec/run *`, curl/wget, nc/socat, dd, cp/mv/chmod/chown,
  ln, tee, zip/unzip, rsync, scp — disparando quando há curinga
  (argumento livre); argumento fixo revisado não dispara. Bateria
  ganha 4 casos de indireção (xargs direto, awk system, sed `e`, tar
  --checkpoint-action), total 34. Allowlist sugerida nunca devolve
  regra de indireção; bun/deno/lua entram como interpretadores.
  Regressões em `tests/indirecao.test.js`.

## 1.0.0 — 2026-12-18
- Nascimento: CLI + demonstração web de auditoria da política de comandos
  de agentes de codificação (settings/MCP/TOML/YAML), classificação
  allowlist/denylist/aprovação/aberta/mista, bateria adversarial
  v2026.12.18 (30 casos, fonte CVE-2026-150232, validade 30 dias),
  relatório pt-BR com achados/severidade/evidência/correção, códigos de
  saída para CI e trilha de auditoria por hash.
