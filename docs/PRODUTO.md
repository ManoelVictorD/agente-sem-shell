# Produto: Agente Sem Shell

Auditoria local da política de comandos de agentes de codificação: classifica allowlist/denylist/aprovação, testa a decisão com bateria adversarial sem executar comando algum e entrega achados e correção em pt-BR, com código de saída para CI.

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## Produto, persona e métricas (ESP-01)

Jobs-to-be-done (JTBD): quando configuro o que meu agente de codificação pode executar, quero provar se a política aguenta contorno antes de confiar nela, para entrada não confiável não virar shell com as minhas credenciais.

Métrica North Star: políticas auditadas que saem de exposto ou crítico para protegido depois da correção recomendada, por reauditoria registrada. Definição registrada neste documento; a ferramenta roda local e não coleta telemetria, então nenhum valor é afirmado sem o registro de quem audita.

Métrica de guarda: nenhum comando da bateria ou da configuração é executado em nenhuma rota, e nenhum valor de segredo é lido ou exibido.

## Árvore de oportunidade e solução (ESP-01, baseline A131)

Método de Teresa Torres (Product Talk): resultado mensurável no topo, oportunidades do cliente no meio, soluções comparadas embaixo e teste de suposição antes de construir a próxima evolução.

Resultado: elevar a parcela de políticas reauditoras com veredito protegido, que é a North Star acima, sem executar comando algum para provar.

Oportunidades derivadas da dor documentada no README:

- Quem escreve denylist acredita estar protegido, porque a lista casa o nome do comando e não as grafias que o shell aceita.
- A indireção na allowlist passa despercebida: liberar ferramenta que executa outra coisa é liberar shell com outro nome.
- A política vive em formatos diferentes por ferramenta, e ninguém audita todos com o mesmo critério.
- Sem código de saída para CI, a regressão da política entra no repositório sem ninguém perceber.

Soluções comparadas:

| Solução | Como ataca a oportunidade | Custo e risco | Decisão |
|---|---|---|---|
| Simulação local da decisão contra bateria adversarial versionada | Prova contorno caso a caso, com achado, severidade e correção em pt-BR, sem executar nada | Bateria contida não é prova absoluta, limite declarado no README | Adotada: evidência forte sem o risco de rodar o comando perigoso |
| Executar os comandos de verdade em ambiente descartável | Mostraria o efeito real de cada contorno | Executa justamente o que a política deveria barrar, pede isolamento perfeito e quebra a guarda do produto | Descartada: o risco e a quebra da promessa de não executar superam o ganho de realismo |
| Revisão manual da configuração por especialista | Olho humano pega contexto que regra não pega | Não escala, não repete igual no CI e depende de quem revisa conhecer todas as grafias | Descartada como rota única: continua bem-vinda como complemento, não como prova repetível |
| Bloqueio em tempo de execução por sandbox do sistema | Contém o dano mesmo se a política falhar | Não corrige a política, varia por sistema operacional e esconde o contorno em vez de nomeá-lo | Adiada: defesa em profundidade válida, mas fora do escopo de auditoria desta ferramenta |

Teste de suposição da próxima evolução (ampliar a bateria com casos novos a cada técnica publicada): hipótese declarada de que técnica nova de contorno aparece em política real antes de virar caso da bateria. Método barato antes de construir automação de coleta: registrar, a cada auditoria feita por quem usa, se algum contorno encontrado fora da bateria passaria pela política auditada. Limiar declarado antes, como hipótese e não como fato: só automatizar a coleta se, em um ciclo de validade da bateria de 30 dias, aparecer pelo menos um contorno real fora dela que a política deixaria passar. Sem esse sinal, a revisão manual da bateria a cada versão basta.

## Classificação de Kano das funcionalidades (ESP-01, baseline A158)

Método de Kano e outros (1984): cada funcionalidade é classificada pelo efeito assimétrico de presença e ausência sobre a satisfação. Origem desta classificação: hipótese registrada com evidência do uso documentado no README, sem amostra de usuários; por isso nenhum coeficiente de satisfação ou de insatisfação é afirmado. Quando houver amostra, aplica-se o par de perguntas funcional e disfuncional e registram-se os coeficientes.

| Funcionalidade | Situação | Classe | Justificativa |
|---|---|---|---|
| Nunca executar comando da bateria nem da configuração | Existente | Obrigatória | É a promessa que permite rodar a auditoria na própria máquina; quebrar isso reprova o produto inteiro |
| Classificação da política pelo desenho, com nota e veredito | Existente | Obrigatória | Sem veredito claro, a auditoria vira lista de casos sem decisão |
| Bateria adversarial versionada com fonte e validade | Existente | Desempenho | Quanto mais contornos reais cobertos, mais forte a evidência; valor proporcional à cobertura |
| Detecção de indireção na allowlist | Existente | Atrativa | Quem audita espera achar denylist fraca; descobrir que a allowlist libera shell disfarçado surpreende e muda a correção |
| Allowlist estreita sugerida a partir dos achados | Existente | Desempenho | Quanto mais pronta para colar, menos trabalho manual entre o achado e a política corrigida |
| Saída em JSON, Markdown e código de saída para CI | Existente | Obrigatória | Sem saída de máquina e código de saída, a auditoria não entra no fluxo de quem mantém repositório |
| Leitura dos formatos reais documentados de cada ferramenta | Existente | Obrigatória | Política que a ferramenta não lê é política que ninguém audita |
| Novos formatos de configuração conforme surgirem | Candidata | Desempenho | Cada formato coberto amplia o público sem mudar a promessa; entra com documento da fonte |
| Coleta automática de técnicas novas para a bateria | Candidata | Atrativa | Encanta quem mantém, mas só se paga se o teste de suposição acima passar do limiar |
| Painel web hospedado com histórico de auditorias | Candidata | Indiferente | A auditoria local e o CI já entregam o veredito; hospedar adiciona conta e dado sem melhorar a prova |
| Correção automática que reescreve a configuração sozinha | Candidata | Reversa | Mexer na política sem revisão humana pode liberar o que devia barrar e destrói a confiança na ferramenta; fora sem justificativa registrada |

Regra de decisão: funcionalidade obrigatória incompleta reprova o lançamento, mesmo com atrativas prontas. Indiferente e reversa não entram sem justificativa registrada neste documento.
