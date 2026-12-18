# Design — cela/cofre de terminal

Identidade própria: **cela de terminal** — cinza chumbo quente
(`--fundo:#141210`, `--painel:#1e1a16`), vermelho sinal (`--sinal:#ff4a3d`,
`--sinal-escuro:#b3231a`), ferrugem para atenção (`--ferrugem:#e08a3c`),
verde musgo para protegido (`--ok:#8fce6e`). Grade de barras verticais no
hero como elemento de bloqueio; carimbo inclinado com o veredito; título
em serifada (Georgia) sobre corpo monoespaçado — laudo de cofre, não
dashboard genérico. Nunca paleta Armadaine; teste de personalidade trava.

Tokens em `src/styles.css` (`:root`): cores de superfície/texto/estado,
famílias, escala de espaçamento `--esp-1..4`, raio e bordas. Componentes:
hero com barras, cartão de entrada, cartão de laudo, achado com faixa de
severidade, caso da bateria com decisão colorida + rótulo textual (cor
nunca é o único sinal), carimbo de estado, toast.

Hierarquia: um foco primário (veredito + nota), corpo 16px, contraste AA
nos textos, foco de teclado visível, alvos ≥44px, `prefers-reduced-motion`
respeitado. Estados: carregando (AUDITANDO…), erro de leitura, vazio
(configuração vazia), exposto/atenção/protegido/crítico, sucesso ao baixar
relatório. Responsivo provado em 1440×900, 768×1024 e 390×844 com
screenshot olhado e regressão visual versionada.
