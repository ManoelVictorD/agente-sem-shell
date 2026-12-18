# Arquitetura

- `src/lib/bateria.js` — bateria adversarial versionada (dados + fonte/validade).
- `src/lib/politica.js` — parser (JSON settings/MCP, TOML, YAML), classificação,
  motor de decisão simulado, auditoria, relatório markdown, código de saída.
  Funções puras, sem I/O e sem caminho de execução.
- `bin/agente-sem-shell.mjs` — CLI: arquivos, `--descobrir`, `--json`, `--md`,
  `--bateria`, trilha de auditoria por hash SHA-256.
- `src/main.js` + `src/styles.css` + `index.html` — demonstração local (Vite,
  base relativa, CSP restritiva, service worker só para shell público).
- `scripts/` — gates: visual/axe/console, frescor, performance, mutação, fuzz, ZAP.
