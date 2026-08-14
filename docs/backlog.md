# Backlog Geral do Projeto - Minha Agenda

Este documento centraliza as histórias de usuário e tarefas técnicas necessárias para a implementação de todas as fases do projeto.

---

## Módulo 1: Fundação & Módulo Acadêmico [CONCLUÍDO]

### [MA-001] US01 - Gerenciamento de Semestres Letivos (RF-001)
- [x] **DB-001:** Entidade `Semestre` no banco de dados relacional e migração Alembic.
- [x] **BE-001/004:** Schemas Pydantic, rotas CRUD no FastAPI, validação de sobreposição e testes Pytest.
- [x] **FE-001/002:** Tela de listagem e formulário modal de Semestres em Next.js.

### [MA-002] US02 - Disciplinas e Controle de Faltas (RF-002)
- [x] **DB-002/003:** Entidades `Disciplina`, `AulaCancelada` e `Feriado` com migração Alembic.
- [x] **BE-005/012:** Schemas Pydantic, rotas CRUD, limite de faltas (`Creditos * 15 * 0.25`), choque de horários e testes.
- [x] **FE-003/008:** Componente `WeeklySchedule` responsivo, timeline real-time, controle de faltas e aulas canceladas.

---

## Módulo 2: Motor de Priorização de Tarefas [CONCLUÍDO]

### [MA-040] US04 - Gerenciamento de Tarefas e Motor de Priorização (RF-003)
- [x] **DB-004:** Entidade `Tarefa` no banco PostgreSQL com migração Alembic.
- [x] **BE-013/016:** Schemas Pydantic, algoritmo de Score de Urgência (\(S = \frac{C \cdot E}{\sqrt{D}}\)), rotas CRUD com ordenação dinâmica e 34 testes automatizados.
- [x] **FE-009/010:** Dashboard de Priorização no Next.js com atualizações otimistas, Regra Híbrida de auto-omissão, confirmação em 2 toques, `TaskBottomSheet` e navegação unificada.

---

## Módulo 3: Avaliações, Provas & Menção UnB (Fase 7 - PRÓXIMA FASE)

### [MA-050] US06 - Gerenciamento de Avaliações e Cálculo de Menção
Como estudante, quero cadastrar as provas, trabalhos e avaliações das minhas disciplinas com seus respectivos pesos, para que o sistema calcule minha média ponderada e a menção esperada (SS, MS, MM, MI, II).

#### Banco de Dados (Database)
- [ ] **DB-005:** Projetar a entidade `Avaliacao` (`id`, `disciplina_id`, `nome`, `data_avaliacao`, `peso`, `nota_obtida`, `status`) com migração Alembic.

#### Backend
- [ ] **BE-017:** Criar schemas Pydantic v2 para `Avaliacao` com validação de pesos e datas.
- [ ] **BE-018:** Implementar rotas CRUD de Avaliações (`/api/v1/avaliacoes`).
- [ ] **BE-019:** Codificar o serviço de cálculo de média ponderada e conversão para a escala de menções da UnB (SS: >= 9.0, MS: 7.0-8.9, MM: 5.0-6.9, MI: 3.0-4.9, II: < 3.0).
- [ ] **BE-020:** Desenvolver testes automatizados no Pytest para o cálculo de menções e conciliação de notas.

#### Frontend Web
- [ ] **FE-011:** Criar aba/modal de Avaliações no detalhe da Disciplina (`/disciplinas`) exibindo o progresso de notas e quanto falta para atingir a menção desejada (MS/SS).
- [ ] **FE-012:** Desenvolver formulário de cadastro rápido de provas (ex: P1, P2, P3, Trabalho Final).

---

## Módulo 4: Calendário Geral Unificado (Fase 8)

### [MA-060] US07 - Calendário Geral Unificado (RF-009)
Como estudante, quero visualizar em um único calendário mensal/semanal minhas aulas, entregas de tarefas e datas de provas para planejar minha rotina sem conflitos.

#### Frontend Web
- [ ] **FE-013:** Criar a página de Calendário Unificado (`/calendario`) que plota simultaneamente em uma única linha do tempo:
  - Aulas fixas da semana (UnB).
  - Prazos de tarefas ordenadas por Score de Urgência.
  - Provas e avaliações marcadas.
- [ ] **FE-014:** Implementar alternador de visão (Mensal vs Semanal) e suporte a filtros por disciplina/contexto.

---

## Módulo 5: PWA & Notificações Locais (Fase 9) [EM ANDAMENTO]

### [MA-070] US08 - Instalação Mobile & Notificações (PWA) (`MA-51`)
Como estudante, quero instalar o aplicativo no celular e receber lembretes de tarefas e limite de faltas diretamente na tela do meu dispositivo.

#### Frontend Web & PWA
- [x] **FE-015:** Configurar `manifest.json`, ícones nativos e Service Worker (`sw.js`) no Next.js para suporte a PWA instalável e casca offline.
- [x] **FE-016:** Refatoração da resolução da URL base da API no frontend em `lib/api-config.ts` (`getApiBase()`).
- [ ] **FE-022:** Implementação de Notificações Locais (Web Push / Service Worker) alertando sobre tarefas vincendas e alerta de limite de faltas.

---

## Módulo 6: Polimento de UX, Performance & Fuso Horário (Fase 11) [EM ANDAMENTO]

### [MA-057] US09 - Cache em Memória, Fuso Horário e Otimização de Performance [CONCLUÍDO]
Como estudante, quero que o aplicativo abra e navegue entre as abas instantaneamente sem telas brancas ou relógios de carregamento, e que os prazos respeitem rigorosamente o fuso horário oficial de Brasília.

#### Backend
- [x] **BE-021:** Padronização da data de referência com `ZoneInfo("America/Sao_Paulo")` nos serviços de priorização e agenda (`priorizacao.py` e `agenda_service.py`).

#### Frontend Web
- [x] **FE-017:** Criação da camada de cache híbrido em memória (`Map`) e `localStorage` com suporte ao padrão Stale-While-Revalidate (`lib/api-cache.ts`).
- [x] **FE-018:** Utilitário `getTodayLocalDateString()` e `parseLocalDate()` para cálculo de datas locais em GMT-3 (`lib/tasks.ts`).
- [x] **FE-019:** Renderização síncrona em 0ms e eliminação de piscadas (*flickers*) nas páginas Agenda, Disciplinas, Horários, Semestres e Avaliações.
- [x] **FE-020:** Sincronização instantânea de cache em atualizações otimistas e expurgo por chaves (`clearCache`).
- [x] **FE-021:** Indicadores visuais de carregamento (`Loader2`) nos botões de formulário e registro do Service Worker com componente `<Script>` do Next.js.
