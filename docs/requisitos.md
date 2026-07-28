# Especificação de Requisitos - Minha Agenda

> **Nota:** Este documento serve como a especificação formal de produto (PRD) e guia de desenvolvimento do ecossistema Minha Agenda. Ele mapeia o escopo, as regras de negócio e as dependências funcionais das entregas.

---

## Controle de Versão e Documento

| Campo | Descrição |
| --- | --- |
| **Autor** | Paulo |
| **Status** | Em Desenvolvimento |
| **Versão** | 1.0.0 |
| **Última Atualização** | 2026-07-07 |

---

## Visão Geral do Ecossistema

O Minha Agenda é uma aplicação voltada para centralizar o calendário de compromissos, prazos acadêmicos e metas de projetos profissionais em um painel diário priorizado. O sistema deve operar sob uma arquitetura desacoplada onde toda a lógica matemática e de cálculo reside no Backend (API FastAPI), enquanto o Frontend Web (Next.js) e o Frontend Mobile (React Native) atuam apenas como interfaces de visualização e entrada de dados.

---

## Requisitos Funcionais (RF)

### 1. Fundação

#### RF-001 - Gerenciamento de Semestres Letivos
* **Módulo:** Acadêmico
* **Objetivo:** Permitir ao usuário planejar e registrar os períodos letivos da universidade para organizar suas disciplinas e prazos.
* **Pré-requisitos:** Nenhum.

##### Campos da Entidade Semestre:
* **Identificador (ID):** Chave primária gerada pelo sistema.
* **Nome/Período:** Texto descritivo (ex: "2026.1", "2026.2"). Deve ser único.
* **Data de Início:** Data em que as aulas começam.
* **Data de Fim:** Data de encerramento do semestre.

##### Regras de Negócio:
1. A data de início deve ser anterior à data de fim.
2. Não deve ser permitido cadastrar dois semestres com períodos de datas sobrepostos.
3. Não deve ser permitido excluir um semestre que possua disciplinas vinculadas (integridade referencial).

##### Cenários de Comportamento:

Cenário: Cadastro de semestre com sucesso
  Dado que o usuário deseja cadastrar o semestre "2026.1"
  E define a data de início como "2026-03-09"
  E define a data de fim como "2026-07-15"
  Quando o usuário confirmar a criação
  Então o sistema deve salvar o semestre no banco de dados
  E retornar uma confirmação de sucesso.

Cenário: Erro ao tentar cadastrar semestre com data de fim anterior à data de início
  Dado que o usuário tenta cadastrar o semestre "2026.1"
  E define a data de início como "2026-07-15"
  E define a data de fim como "2026-03-09"
  Quando o usuário confirmar a criação
  Então o sistema deve rejeitar a criação
  E exibir a mensagem: "A data de fim do semestre deve ser posterior à data de início."

---

#### RF-002 - Gerenciamento de Disciplinas e Controle de Faltas
* **Módulo:** Acadêmico
* **Objetivo:** Permitir ao usuário cadastrar disciplinas vinculadas ao semestre ativo, definindo os créditos, a sala de aula e os horários das aulas na semana para calcular limites de falta, emitir avisos de choque de horário e gerenciar as presenças automáticas.
* **Pré-requisitos:** RF-001 (precisa do Semestre ativo cadastrado).

##### Campos da Entidade Disciplina (Tabela Única):
* **Identificador (ID):** Chave primária.
* **ID do Semestre:** Chave estrangeira ligando ao semestre ativo.
* **Nome:** Nome da matéria (ex: "Cálculo 1").
* **Créditos:** Total de créditos (ex: 4).
* **Horas por Encontro:** Horas de aula por dia de encontro (ex: 2 para a maioria, 4 para laboratórios).
* **Sala:** Texto livre (ex: "Terças no PAT 09 / Quintas no SG-11").
* **Faltas Acumuladas (Horas):** Contador de horas de faltas (inicia em 0).
* **Horarios (JSON):** Lista de encontros armazenando dia da semana em inteiro numérico (0=Domingo, 1=Segunda, etc.) e horário (ex: `[{"dia_semana": 2, "horario_inicio": "14:00"}, {"dia_semana": 4, "horario_inicio": "14:00"}]`). O frontend é responsável por converter a exibição para texto.
* **Status:** Status da disciplina (Ativa, Concluída, Trancada).

##### Regras de Negócio:
1. **Cálculo do Limite de Faltas (Horas):**
   * Limite de Faltas (Horas) = Créditos * 15 * 0.25
2. **Cálculo de Dias de Falta Permitidos (Exibição Inicial):**
   * Se o resto da divisão de Limite de Faltas (Horas) por Horas por Encontro for igual a zero:
     * Dias Permitidos = (Limite de Faltas (Horas) / Horas por Encontro) - 1
   * Caso contrário:
     * Dias Permitidos = Parte Inteira de (Limite de Faltas (Horas) / Horas por Encontro)
3. **Cálculo de Dias de Falta Restantes:**
   * Horas Restantes = Limite de Faltas (Horas) - Faltas Acumuladas (Horas)
   * Se Horas Restantes for menor ou igual a zero:
     * Dias Restantes = 0
   * Senão se o resto da divisão de Horas Restantes por Horas por Encontro for igual a zero:
     * Dias Restantes = (Horas Restantes / Horas por Encontro) - 1
   * Senão:
     * Dias Restantes = Parte Inteira de (Horas Restantes / Horas por Encontro)
4. **Presença por Omissão (Default):**
   * O sistema assume presença automática de 100% nas aulas. O contador de faltas só incrementa se o usuário marcar ativamente a falta no dia da aula no calendário.
5. **Aviso de Choque de Horários:**
   * Ao cadastrar/editar uma disciplina, o backend deve verificar se há sobreposição de dia e horário com outra disciplina do mesmo semestre letivo (considerando o `horario_inicio` e as `Horas por Encontro`).
   * Caso haja choque, o backend retorna um aviso de erro suave (warning) com a mensagem de colisão, mas a gravação é permitida se o usuário confirmar a operação.
6. **Mapeamento de Tarefas no Calendário:**
   * Tarefas associadas à disciplina que possuem data de vencimento (Deadline) são plotadas no calendário da Dashboard no dia do vencimento.

> **Nota de Evolução Futura:** Se no futuro houver necessidade de suportar disciplinas com encontros de durações diferentes na mesma semana (ex: aula de 2 horas na terça e de 4 horas na quinta), a estrutura deverá ser refatorada. O campo `Horas por Encontro` será removido da entidade `Disciplina` e migrado para uma nova tabela associativa `HorarioDisciplina`, que mapeará cada dia da semana e sua respectiva carga horária.

##### Cenários de Comportamento:

Cenário: Cadastro de matéria comum (4 créditos, encontros de 2h)
  Dado que o usuário cadastra "Cálculo 1" com "4" créditos
  E define "2" horas por encontro
  Quando o sistema salvar os dados
  Então deve calcular o limite de "15" horas de falta
  E exibir "7 dias de falta permitidos" no início.

Cenário: Cadastro de laboratório (2 créditos, encontros de 4h)
  Dado que o usuário cadastra "Laboratório de Física" com "2" créditos
  E define "4" horas por encontro
  Quando o sistema salvar os dados
  Então deve calcular o limite de "7.5" horas de falta
  E exibir "1 dia de falta permitido" no início.

Cenário: Atualização de dias restantes após registrar faltas
  Dado que "Cálculo 1" tem 4 créditos, encontros de 2h e possui "4" horas de faltas registradas (2 faltas marcadas)
  Quando o sistema calcular o status
  Então as Horas Restantes devem ser "11" horas
  E os Dias de Falta Restantes exibidos devem ser "5" dias.
  (Cálculo: Como 11 não é divisível por 2 de forma exata, Dias Restantes = Parte Inteira de (11 / 2) = 5)

---

#### RF-009 - Gerenciamento de Compromissos (Eventos)
* **Módulo:** Fundação / Agenda
* **Objetivo:** Permitir ao usuário agendar compromissos com horário marcado ou de dia inteiro (ex: reuniões, consultas, provas, eventos) para visualização na timeline da Dashboard e no calendário, sem interferir no algoritmo de priorização de tarefas (RF-004).
* **Pré-requisitos:** Nenhum (vínculos com Disciplinas ou Projetos são opcionais).

##### Campos da Entidade Compromisso:
* **Identificador (ID):** Chave primária gerada pelo sistema.
* **Título:** Texto curto descritivo (ex: "Reunião de Alinhamento", "Consulta Médica").
* **Descrição:** Texto descritivo detalhado (opcional).
* **Data e Hora de Início:** Data e hora de início (exibição em padrão brasileiro: `10/08/2026 14:00`).
* **Data e Hora de Fim:** Data e hora de término (exibição em padrão brasileiro: `10/08/2026 15:00`).
* **Dia Inteiro (is_all_day):** Booleano (padrão = false). Se verdadeiro, o sistema ignora o horário específico e exibe o evento no topo do dia.
* **Local / Link:** Texto curto contendo local físico ou URL de reunião remota (opcional).
* **Contexto (Etiqueta):** Pessoal, Acadêmico ou Profissional.
* **ID da Disciplina (Opcional):** Vínculo com matéria se o contexto for Acadêmico (nullable).
* **ID do Projeto (Opcional):** Vínculo com projeto se o contexto for Profissional (nullable).

##### Regras de Negócio:
1. **Validação Temporal:**
   * A `Data e Hora de Fim` deve ser estritamente posterior à `Data e Hora de Início`.
2. **Aviso de Choque de Horários (Alerta Suave):**
   * Ao cadastrar ou editar um compromisso que possua horário definido (`is_all_day = false`), o backend deve verificar se há sobreposição de horário com outro compromisso ativo no mesmo dia.
   * Havendo choque, o backend retorna uma resposta de aviso (warning) detalhando os eventos colidentes, mas permite o salvamento se o usuário confirmar a operação.
3. **Isolamento do Algoritmo de Priorização (RF-004):**
   * Compromissos não possuem estimativa de esforço nem pontuação de urgência. Eles não entram na fila ordenada de tarefas da Dashboard, sendo exibidos exclusivamente na grade horária/timeline do dia de acordo com seu horário de início.
4. **Comportamento no Calendário e Dashboard:**
   * Compromissos agendados são plotados no calendário semanal e na visualização diária da Dashboard no respectivo dia de ocorrência.

##### Cenários de Comportamento:

Cenário: Cadastro de compromisso com sucesso
  Dado que o usuário deseja agendar "Reunião de Alinhamento"
  E define o início como "10/08/2026 às 14:00" e fim como "10/08/2026 às 15:00"
  Quando o usuário confirmar o cadastro
  Então o sistema deve salvar o compromisso no banco de dados
  E exibir o compromisso na timeline das 14:00 da Dashboard.

Cenário: Erro ao tentar cadastrar compromisso com horário final anterior ao inicial
  Dado que o usuário tenta agendar um compromisso
  E define o início como "10/08/2026 às 15:00" e fim como "10/08/2026 às 14:00"
  Quando o usuário confirmar a criação
  Então o sistema deve rejeitar a criação
  E exibir a mensagem: "A data e hora de término deve ser posterior à data e hora de início."

Cenário: Aviso suave ao agendar compromisso com choque de horário
  Dado que já existe um compromisso "Consulta Médica" das 14:00 às 15:00 no dia "10/08/2026"
  Quando o usuário tenta cadastrar "Reunião de Equipe" das 14:30 às 15:30 no mesmo dia
  Então o backend deve retornar um aviso de sobreposição com "Consulta Médica"
  E solicitar confirmação do usuário para concluir o agendamento.

---

### 2. Módulo Tarefas

#### RF-003 - Gerenciamento Geral de Tarefas (To-Do)
* **Módulo:** Tarefas
* **Objetivo:** Permitir ao usuário criar, editar e excluir tarefas associadas aos seus contextos (Pessoal, UnB, Empresa) para alimentar o motor de priorização.
* **Pré-requisitos:** Nenhum (as conexões com Disciplinas e Projetos são opcionais).

##### Campos da Entidade Tarefa:
* **Identificador (ID):** Chave primária.
* **Título:** Texto curto.
* **Descrição:** Texto descritivo (opcional).
* **Contexto (Etiqueta):** Pessoal, Acadêmico ou Profissional.
* **Esforço:** Inteiro de 1 a 5 (padrão = 1).
* **Data Limite (Deadline):** Data de vencimento da tarefa.
* **ID da Disciplina (Opcional):** Vínculo com matéria se o contexto for Acadêmico (nullable).
* **ID do Projeto/Sprint (Opcional):** Vínculo com projeto/sprint se o contexto for Profissional (nullable).
* **Status:** 
  * Se contexto = Profissional: To Do, In Progress, In Review, Done (conforme RF-008).
  * Se outros contextos: Pendente, Concluída.

---

#### RF-004 - Algoritmo de Priorização Dinâmica
* **Módulo:** Tarefas
* **Objetivo:** Ordenar a fila de tarefas diárias calculando o Score de Urgência de forma configurável e evidenciando as pendências mais críticas.
* **Pré-requisitos:** RF-003 (as tarefas precisam estar cadastradas para sofrerem priorização).

##### Regras de Negócio:
1. **Configuração de Pesos de Contexto (C):**
   * O sistema deve permitir ao usuário customizar o valor dos pesos de cada contexto nas configurações do aplicativo.
   * Por padrão, a aplicação inicializa os seguintes valores de peso (default):
     * Profissional = 3
     * Acadêmico = 2
     * Pessoal = 1
2. **Cálculo do Score de Urgência:**
   * O Score é calculado com base no prazo e na prioridade intrínseca da tarefa:
     * **Se a Data Limite for Nula/Vazia (Tarefa sem Prazo):**
       * O sistema adota um valor de Dias Restantes Padrão (`D_padrao`) para o cálculo de urgência.
       * Por padrão, a aplicação inicializa `D_padrao = 14` dias (customizável pelo usuário nas configurações do app).
       * O cálculo do Score para essas tarefas passa a ser: `Score = (C * Esforço) / D_padrao`.
     * **Se a Data Limite estiver preenchida:**
       * O sistema calcula a diferença em dias: `D = Data Limite - Data Atual`.
       * Se D menor que 0 (atrasada): `Score = (C * Esforço) * (10 + valor_absoluto(D))`
       * Se D igual a 0 (vence hoje): `Score = (C * Esforço) * 5`
       * Se D maior que 0 (futura): `Score = (C * Esforço) / raiz_quadrada(D)`
       *(Nota: O uso da raiz quadrada no divisor D amortece o impacto de prazos longos, evitando que tarefas de alto esforço fiquem excessivamente desvalorizadas na priorização da Dashboard quando o prazo ainda está distante).*
3. **Ordenação da Fila:**
   * A Dashboard deve exibir as tarefas não concluídas ordenadas do maior `Score` para o menor.

---

### 3. Módulo Acadêmico Completo

#### RF-005 - Gerenciamento de Avaliações e Notas
* **Módulo:** Acadêmico
* **Objetivo:** Permitir ao usuário cadastrar a estrutura de provas, projetos e trabalhos de cada disciplina (pesos, datas) e lançar as notas obtidas para computar a média parcial acumulada e a menção correspondente.
* **Pré-requisitos:** RF-002 (a avaliação deve pertencer a uma disciplina existente).

##### Campos da Entidade Avaliação:
* **Identificador (ID):** Chave primária.
* **ID da Disciplina:** Vínculo obrigatório com a disciplina correspondente.
* **Nome:** Nome descritivo (ex: "Prova 1").
* **Peso:** O peso da nota no cálculo final (ex: 2.0).
* **Nota Obtida:** Valor decimal de 0.0 a 10.0 (inicia como nulo/vazio).
* **Data da Avaliação:** Data limite de entrega ou aplicação (para exibição no calendário).
* **Status:** Pendente (sem nota) ou Concluída (com nota).

##### Regras de Negócio:
1. **Validação da Nota e Peso:** Nota deve estar entre 0.0 e 10.0. Caso o usuário não preencha o campo "Peso", o sistema deve assumir automaticamente o valor padrão `1.0` (evitando erro de divisão por zero).
2. **Cálculo da Média Parcial e Menção Parcial:**
   * Média Parcial = Soma (Nota Obtida * Peso) / Soma (Pesos das Avaliações com Status Concluída).
   * O sistema converte a Média Parcial na Menção Parcial correspondente (SS, MS, MM, MI, II, SR) usando a escala padrão da UnB.
   * Se nenhuma avaliação foi concluída, a Média Parcial é 0.0 e a Menção Parcial é "SR".

---

#### RF-006 - Cálculo Preditivo de Menção
* **Módulo:** Acadêmico
* **Objetivo:** Calcular dinamicamente a nota mínima necessária nas avaliações pendentes para alcançar a menção alvo definida na disciplina.
* **Pré-requisitos:** RF-005 (as avaliações precisam existir e a média parcial deve estar calculada).

##### Regras de Negócio:
1. **Definição da Nota Alvo da Disciplina:**
   * O sistema mapeia o valor mínimo da Menção Alvo definida na disciplina (SS = 9.0, MS = 7.0, MM = 5.0, MI = 3.0, II = 0.1).
2. **Cálculo da Nota Necessária (Avaliação Única Pendente):**
   * Se restar apenas uma avaliação pendente, a nota necessária para alcançar a menção alvo é calculada por:
     * Nota Necessária = ( (Nota Alvo * Soma de Todos os Pesos) - Soma(Nota Obtida * Peso das Concluídas) ) / Peso da Pendente
3. **Múltiplas Avaliações Pendentes:**
   * Se houver mais de uma avaliação pendente, o sistema deve assumir que o usuário precisa tirar a mesma nota em todas elas (média aritmética necessária) para atingir o objetivo, dividindo a pontuação restante de forma igualitária entre os pesos das pendentes.
4. **Tratamento de Notas Inalcançáveis:**
   * Se a nota calculada necessária for maior que 10.0, a interface deve exibir a mensagem "Inalcançável" (ou indicar alerta visual para ajuste de meta).
   * Se a nota necessária calculada for menor ou igual a 0.0, a interface deve exibir "Garantido".

---

### 4. Módulo Profissional

#### RF-007 - Gerenciamento de Projetos e Sprints
* **Módulo:** Profissional
* **Objetivo:** Permitir ao usuário cadastrar seus projetos corporativos e gerar automaticamente toda a estrutura de sprints sequenciais para o planejamento de tarefas.
* **Pré-requisitos:** Nenhum.

##### Entidade Projeto (Campos de Entrada no Cadastro):
* **Identificador (ID):** Chave primária.
* **Nome:** Nome do projeto (ex: "Refatoração da API").
* **Descrição:** Descrição livre (opcional).
* **Data de Início:** Data em que a primeira sprint do projeto deve começar.
* **Duração da Sprint:** Opção selecionável (1 semana [7 dias] ou 2 semanas [14 dias]).
* **Quantidade de Sprints:** Número total de sprints planejadas para o projeto (ex: 4).
* **Status:** Active, Completed, Archived.

##### Entidade Sprint (Gerada Automaticamente):
* **Identificador (ID):** Chave primária.
* **ID do Projeto:** Chave estrangeira vinculando ao projeto correspondente.
* **Nome:** Nome gerado automaticamente (ex: "Sprint 1", "Sprint 2").
* **Data de Início:** Calculada dinamicamente com base na data de fim da sprint anterior.
* **Data de Fim:** Calculada dinamicamente: Data de Início + Duração Escolhida.
* **Status:** Active (apenas uma por projeto pode estar ativa), Planned, Closed.

##### Regras de Negócio:
1. **Geração Automatizada de Sprints (Bulk Insert):**
   * Ao salvar um novo projeto, o backend deve gerar automaticamente a quantidade solicitada de sprints de forma encadeada (a Sprint N+1 inicia no dia seguinte ao término da Sprint N).
2. **Deadline Automático de Tarefas (Abordagem Dinâmica):**
   * Toda tarefa associada a uma Sprint que não tenha uma data limite preenchida pelo usuário terá o seu prazo limite calculado dinamicamente pelo backend. O campo data_limite da tabela de tarefas permanece nulo no banco de dados.
   * Ao buscar as tarefas (para a Dashboard ou relatórios), o backend executa uma junção (JOIN) com a tabela de Sprints e assume a data de fim da sprint associada se o prazo da tarefa for nulo (equivalente a COALESCE(tarefa.data_limite, sprint.data_fim)).
   * Isso garante consistência de dados: se a data de fim de uma Sprint for alterada no futuro, o deadline de todas as suas tarefas vinculadas sem prazo explícito é automaticamente atualizado em tempo de execução, sem necessidade de atualizações em lote ou em cascata no banco de dados.
3. **Cálculo de Progresso da Sprint:**
   * O progresso da sprint ativa do projeto é calculado com base na estimativa de Esforço (pontos de 1 a 5) das tarefas associadas a ela:
     * Progresso (%) = (Soma do Esforço das Tarefas com Status "Done") / (Soma do Esforço de Todas as Tarefas da Sprint) * 100
     * Caso o usuário crie uma tarefa sem definir o esforço, o sistema assume esforço = 1.

---

#### RF-008 - Kanban Corporativo (Status de Tarefas) - [Prioridade Baixa]
* **Módulo:** Profissional
* **Objetivo:** Implementar fluxos de trabalho avançados para as atividades da empresa, mapeando os estágios de desenvolvimento antes da conclusão.
* **Pré-requisitos:** RF-007 e RF-003 (as tarefas corporativas herdam os status do Kanban e associam-se a sprints).

##### Regras de Negócio (Evolução Futura):
1. **Status Estendido em Inglês:**
   * O fluxo de Kanban corporativo do Módulo Profissional utiliza os status em inglês: `To Do`, `In Progress`, `In Review` e `Done`.
   * As tarefas gerais dos contextos "Acadêmico" e "Pessoal" utilizam a nomenclatura simplificada em português: `Pendente` e `Concluída`.
2. **Associação Flexível:**
   * Uma tarefa do contexto Profissional pode ser criada sem vínculo com nenhum Projeto ou Sprint (sendo tratada como uma atividade geral da empresa, como "Reunião de Alinhamento Semanal").

---

## Jornada do Usuário e Requisitos de Interface (UI/UX)

Esta seção mapeia os fluxos visuais e a usabilidade do ecossistema Minha Agenda no dia a dia, servindo de guia para o desenvolvimento do frontend Next.js e Mobile.

### 1. Painel Principal (Dashboard)
* **Visualização Semanal (Calendário):**
  * **Desktop:** Deve exibir uma barra contínua com 7 dias de calendário (o dia anterior, hoje e os próximos 5 dias).
  * **Mobile:** Deve exibir a mesma estrutura de 7 dias em um carrossel horizontal deslizável, centralizado no dia de "Hoje" por padrão.
  * Cada dia da semana deve exibir um indicador visual sutil (ex: pontos coloridos) para sinalizar a existência de aulas ou tarefas agendadas.
  * **Regra de Trancamento:** Caso uma disciplina seja alterada para o status "Trancada", as suas respectivas aulas recorrentes devem sumir imediatamente da visualização do calendário e do "Resumo do Dia". A matéria trancada só deve ser visível na tela de estatísticas acadêmicas.
* **Resumo do Dia (Daily Briefing):**
  * Uma seção focada que exibe uma visão unificada dos compromissos e tarefas urgentes que vencem ou devem ser realizadas hoje.
* **Indicador de Sprint (Módulo Profissional):**
  * Exibição de um cabeçalho sutil e discreto no topo da Dashboard principal indicando o status da Sprint corporativa ativa (Ex: `Sprint Ativa: Sprint 42 (Restam 5 dias | Progresso: 30%)`).
* **Filtros de Contexto:**
  * A Dashboard deve dispor de controles visuais (ex: abas ou botões de filtro rápido) para alternar entre a exibição consolidada (todos os contextos) ou visualizar apenas um contexto isolado (ex: ver apenas compromissos/tarefas do "Acadêmico", "Profissional" ou "Pessoal").
* **Botão de Acesso Rápido:**
  * Um botão fixo na tela inicial para criação instantânea de tarefas.

### 2. Fluxo de Criação Rápida de Tarefas
Ao clicar em "Adicionar Tarefa", o fluxo de tela deve ser dinâmico:
1. O usuário digita o título da tarefa.
2. O usuário seleciona a etiqueta de contexto (Acadêmico, Profissional, Pessoal).
3. **Se contexto = Acadêmico:** O formulário exibe um campo de seleção opcional (nullable) contendo as disciplinas ativas. O usuário pode deixar sem disciplina (para tarefas gerais da faculdade, como "Ir na SAA").
4. **Se contexto = Profissional:** O formulário exibe um campo de seleção opcional (nullable) contendo os projetos ativos. O usuário pode deixar sem projeto (para tarefas gerais da empresa, como "Preencher folha de ponto").

### 3. Cancelamento de Aula e Feriados
* **Cancelamento de Aula:**
  * O usuário pode clicar em uma aula específica no calendário semanal e selecionar "Marcar como cancelada".
  * Visualmente, o bloco da aula daquele dia específico deve ficar semitransparente (estilo desabilitado).
  * A aula cancelada não deve constar no "Resumo do Dia" de hoje, e o backend não deve contabilizar a falta nesse dia.
* **Feriados e Recessos:**
  * O backend deve integrar-se com uma API de feriados para buscar recessos nacionais e do Distrito Federal (DF).
  * Os feriados locais e nacionais devem ser plotados automaticamente no calendário semanal como dias de recesso (bloqueando ou sinalizando a ausência de aulas e expediente).

### 4. Gestão de Notificações
* **Canal Primário:** Push Notifications nativas de navegador (PWA). O envio deve ser gerido via `Arq` + `Redis`. Não haverá uso de Bots de Telegram ou e-mails, focando unicamente em Web Push para manter o escopo enxuto.

### 5. Formatação de Data e Hora (Internacionalização)
* **Formato de Data:** 
  * Padrão compacto: `DD-MM` para exibições em calendários, listas móveis e cards resumidos.
  * Padrão expandido: `DD-MM-YYYY` quando houver espaço na tela (ex: formulários, detalhe da tarefa).
* **Formato de Hora:**
  * Deve utilizar estritamente o relógio de 24 horas (ex: `14:00` em vez de `2:00 PM`). Mapear isso em todas as entradas e saídas de hora da aplicação.

---

## Requisitos Não-Funcionais (RNF)

Os requisitos não-funcionais definem as restrições técnicas, de qualidade, segurança e governança de código do ecossistema Minha Agenda.

### RNF-001 - Latência e Performance
* **Categoria:** Performance
* **Descrição:** A API do backend desenvolvida em FastAPI deve responder em menos de 100ms para operações de leitura e gravação comuns em condições ideais de rede.

### RNF-002 - Desacoplamento Arquitetural (Clientes "Burros")
* **Categoria:** Arquitetura
* **Descrição:** 100% da lógica matemática (média final, menção preditiva, priorização de tarefas, prazos de sprints) deve residir no backend Python. Os clientes Frontend Web (Next.js) e Mobile (React Native) devem atuar puramente como renderizadores de dados, garantindo que qualquer alteração de lógica reflita instantaneamente nos dois clientes sem necessidade de atualizar os apps.

### RNF-003 - Portabilidade PWA
* **Categoria:** Portabilidade
* **Descrição:** O frontend web Next.js deve ser configurado como Progressive Web App (PWA), permitindo ser "instalado" na tela de início de dispositivos mobile (Android e iOS) para uso responsivo, simulando a experiência de um aplicativo nativo.

### RNF-004 - Camada de Persistência Separada (Clean Architecture)
* **Categoria:** Manutenibilidade
* **Descrição:** Em conformidade com a ADR-001, a camada de banco de dados do backend Python deve utilizar **SQLAlchemy 2.0 (Type-Annotated)** para mapeamento de tabelas e **Pydantic v2** para validação de dados de entrada/saída da API. Isso garante o isolamento da lógica do banco em relação às rotas HTTP.

### RNF-005 - Processamento em Segundo Plano (Background Tasks)
* **Categoria:** Escalabilidade
* **Descrição:** O processamento assíncrono (ex: agendamento de notificações push e leitura periódica de feriados via API) deve ser orquestrado por uma fila de tarefas utilizando **Arq + Redis** rodando em container Docker separado.

### RNF-006 - Isolamento de Ambiente (Dockerization)
* **Categoria:** Confiabilidade
* **Descrição:** Todo o ecossistema local (banco de dados PostgreSQL, cache/fila Redis e API Python) deve rodar isolado em containers Docker e ser orquestrado via `docker-compose`. Os volumes do PostgreSQL e Redis devem ser persistidos no host do usuário.

### RNF-007 - Governança de Código e Integração Contínua (CI)
* **Categoria:** Qualidade
* **Descrição:** 
  * O repositório adotará o fluxo de ramificação **GitFlow**. Commits diretos na branch `main` devem ser bloqueados por regras do GitHub.
  * O desenvolvimento ocorrerá em branches do tipo `feature/` e será integrado via Pull Requests (PRs).
  * Uma pipeline do **GitHub Actions (CI)** deve rodar automaticamente em cada PR para validar testes automatizados e formatação de código antes de autorizar o merge.

---

## Premissas e Mitigações de Riscos do MVP

Esta seção documenta as simplificações deliberadas e tratamentos de exceção adotados para o MVP, visando manter o desenvolvimento ágil e evitar o excesso de complexidade técnica inicial.

### 1. Ajustes e Propagação de Datas em Sprints (Módulo Profissional)
* **Cenário:** Se o usuário precisar alterar a data de início ou fim de uma Sprint em andamento após a geração automática em lote (Bulk Insert) do projeto.
* **Mitigação no MVP:** O ajuste de calendário de uma Sprint específica pode ser feito de forma manual no frontend e persistido no backend. Graças ao cálculo dinâmico de deadlines (RF-007), as tarefas da Sprint herdarão o novo prazo de término de forma automática na Dashboard sem a necessidade de lógicas complexas de propagação em cascata na tabela de tarefas.

### 2. Normalização de Pesos das Avaliações (Módulo Acadêmico)
* **Cenário:** Se a soma dos pesos das avaliações cadastradas em uma disciplina for diferente de 10 (ex: pesos distribuídos em escala de 100 pontos, ou professor que adiciona uma prova extra flutuante).
* **Mitigação no MVP:** O backend calculará a média parcial e as notas necessárias normalizando a fração com base na soma real dos pesos cadastrados, em vez de assumir uma divisão fixa por 10. A nota final resultante sempre será normalizada para a escala clássica de 0.0 a 10.0 para determinação da menção UnB.

---

## Roadmap de Evolução Futura e Integrações

Esta seção lista os recursos e melhorias planejados para versões posteriores do ecossistema, garantindo que o design atual da aplicação permaneça escalável e preparado para evoluções.

### 1. Inteligência Artificial (Módulo IA)
* **Cadastro de Grade Automático:** O sistema permitirá que o usuário faça upload de um arquivo PDF contendo o plano de ensino da disciplina da UnB. Uma IA extrairá automaticamente as avaliações, datas de provas, critérios de cálculo e pesos, efetuando o cadastro de forma transparente.
* **Agendamento Assistido:** A IA analisará o seu ritmo de entregas e comportamento para sugerir blocos de estudo inteligentes na agenda.

### 2. Integrações de Calendário Externo
* **Feed iCal:** Exposição de um endpoint no backend que gere um feed em formato padrão iCal, permitindo a sincronização das tarefas e compromissos da agenda com ferramentas de mercado (Google Calendar, Apple Calendar, Outlook).

### 3. Integração MinhaGradeUnB
* **Sincronização de Histórico:** Integração com dados ou exportações da plataforma MinhaGradeUnB para preencher automaticamente disciplinas cursadas anteriormente e automatizar a grade recomendada para o semestre ativo.

### 4. Backups e Exportação de Dados
* **Portabilidade de Informações:** Mecanismo simples de exportação da base de dados local do usuário em formato JSON, permitindo salvamento em iCloud ou download físico para evitar perda de histórico.
