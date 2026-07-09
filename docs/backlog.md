# Backlog - Módulo 1: Fundação (Acadêmico UnB)

Este documento centraliza as histórias de usuário e tarefas técnicas necessárias para a implementação do Módulo de Fundação (RF-001 e RF-002), utilizando uma divisão profissional por camadas (Fatias Horizontais).

---

## [MA-001] US01 - Gerenciamento de Semestres Letivos (RF-001)

Como usuário do Minha Agenda, quero cadastrar e gerenciar meus semestres letivos para organizar minhas disciplinas cronologicamente.

### Critérios de Aceitação (Definition of Done - DoD)
- [ ] O sistema deve permitir criar um Semestre com Nome/Período (único), Data de Início e Data de Fim.
- [ ] A Data de Início deve ser estritamente anterior à Data de Fim.
- [ ] Não deve ser permitido cadastrar semestres cujos intervalos de datas se sobreponham a semestres existentes.
- [ ] Não deve ser permitida a exclusão de um semestre se houver disciplinas ativas vinculadas a ele.

### Quadro de Tarefas Técnicas

#### Banco de Dados (Database)
- [ ] **DB-001:** Projetar a entidade `Semestre` no banco de dados relacional e criar a migração inicial com Alembic.

#### Backend
- [ ] **BE-001:** Criar schemas do Pydantic para validação de dados de entrada/saída de Semestre.
- [ ] **BE-002:** Implementar rotas CRUD no FastAPI (`POST /semestres`, `GET /semestres`, `PUT /semestres/{id}`, `DELETE /semestres/{id}`).
- [ ] **BE-003:** Implementar regras de validação (impedir datas invertidas e sobreposição) na camada de serviço/rotas do backend.
- [ ] **BE-004:** Criar suíte de testes de integração com Pytest para garantir o comportamento das rotas de Semestre e regras de validação.

#### Frontend Web
- [ ] **FE-001:** Desenvolver tela de listagem de Semestres com visualização limpa e status do período.
- [ ] **FE-002:** Criar formulário modal/página para cadastro e edição de Semestre com tratamento amigável de erros da API.

---

## [MA-002] US02 - Disciplinas e Controle de Faltas (RF-002)

Como estudante da UnB, quero cadastrar disciplinas vinculadas ao semestre ativo, definindo os horários das aulas e créditos, para calcular meus limites e gerenciar faltas.

### Critérios de Aceitação (Definition of Done - DoD)
- [ ] Toda disciplina deve estar vinculada a um semestre letivo ativo.
- [ ] O sistema deve calcular automaticamente o Limite de Faltas (Horas) como: `Créditos * 15 * 0.25`.
- [ ] O sistema deve exibir a contagem inicial de dias de falta permitidos.
- [ ] Ao cadastrar ou editar uma disciplina, o backend deve verificar se há choque de horários (dia e horário de início + duração de encontros) com matérias do mesmo semestre e emitir um aviso (warning), permitindo salvar se o usuário confirmar.
- [ ] O sistema assume presença por omissão (100% de presença por padrão); as faltas só aumentam se marcadas ativamente.

### Quadro de Tarefas Técnicas

#### Banco de Dados (Database)
- [ ] **DB-002:** Projetar a entidade `Disciplina` mapeando chaves estrangeiras, contador de faltas e adicionando campo JSON para armazenar os horários das aulas. Criar a respectiva migração com Alembic.
- [ ] **DB-003:** Projetar a entidade `AulaCancelada` (ligada à Disciplina e contendo a data da exceção) e a entidade `Feriado` (data e descrição). Gerar migração com Alembic.

#### Backend
- [ ] **BE-005:** Desenvolver schemas Pydantic para validação de dados de entrada/saída de Disciplina (incluindo o formato JSON dos horários).
- [ ] **BE-006:** Implementar rotas CRUD no FastAPI para Disciplinas vinculadas ao semestre.
- [ ] **BE-007:** Codificar a lógica matemática de limite de faltas e cálculo de dias restantes com base em encontros.
- [ ] **BE-008:** Implementar o algoritmo de verificação de choque de horários no backend.
- [ ] **BE-009:** Implementar integração com API externa de feriados (ex: BrasilAPI) e rota para sincronização sob demanda.
- [ ] **BE-010:** Criar endpoints para registrar exceções de cancelamento de aulas específicas (`POST/DELETE /disciplinas/{id}/cancelamentos`).
- [ ] **BE-011:** Adaptar a contagem de faltas e exibições do calendário no backend para desconsiderar aulas em feriados ou que foram canceladas.
- [ ] **BE-012:** Desenvolver testes automatizados (unitários e integração) para regras de cálculo de faltas, choque de horários, feriados e cancelamentos.

#### Frontend Web
- [ ] **FE-003:** Desenvolver tela de listagem de disciplinas da grade ativa com contadores visuais de faltas restantes.
- [ ] **FE-004:** Desenvolver formulário de cadastro de disciplina com inserção dinâmica de múltiplos horários e alerta visual de choque de horários.
- [ ] **FE-005:** Implementar ação visual para o usuário marcar uma aula como cancelada a partir do calendário.
- [ ] **FE-006:** Estilizar feriados e aulas canceladas (semitransparentes/desabilitados) no calendário semanal.
