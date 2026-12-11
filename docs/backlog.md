# Backlog de Engenharia - Minha Agenda

Este documento consolida as histórias de usuário entregues e o backlog planejado para as próximas evoluções do ecossistema.

---

## Módulo 1: Fundação Acadêmica [CONCLUÍDO]

### US01 - Gerenciamento de Semestres Letivos (RF-001)
- [x] Entidade `Semestre` no PostgreSQL com migração Alembic.
- [x] Schemas Pydantic v2, rotas CRUD (`/api/v1/semestres`), validação de sobreposição de datas e testes Pytest.
- [x] Tela `/semestres` com listagem, busca, destaque do semestre ativo e formulário modal.

### US02 - Disciplinas, Grade Semanal e Controle de Faltas (RF-002)
- [x] Entidades `Disciplina`, `AulaCancelada`, `Feriado` e `FaltaAula` com migrações Alembic.
- [x] Rotas CRUD de disciplinas, cálculo de limite de faltas, validação de choque de horários, endpoints bulk de cancelamentos e sincronização de feriados.
- [x] Registro idempotente de faltas por data (`/api/v1/faltas`) com bloqueio transacional e estorno automático ao cancelar aula.
- [x] Telas `/disciplinas` e `/horarios` com grade semanal responsiva e painel de ações por aula.

---

## Módulo 2: Motor de Priorização de Tarefas [CONCLUÍDO]

### US03 - Tarefas e Score de Urgência (RF-003 / RF-004)
- [x] Entidade `Tarefa` no PostgreSQL com migração Alembic e restrição de esforço (`1` a `5`).
- [x] Algoritmo de Score de Urgência (`(C * E) / sqrt(D)` para futuras, com multiplicadores para hoje e atrasadas) e ordenação dinâmica em `/api/v1/tarefas`.
- [x] Tela `/tarefas` com paginação (`limit`/`offset`), filtros por contexto/status, atualização otimista com rollback, confirmação em 2 toques e preservação de rascunho local.

---

## Módulo 3: Avaliações, Provas & Menção UnB [CONCLUÍDO]

### US04 - Avaliações e Simulador de Menção (RF-005 / RF-006)
- [x] Entidade `Avaliacao` no PostgreSQL com migração Alembic.
- [x] Rotas CRUD de avaliações, serviço `mencao_service.py` (escala `SS`, `MS`, `MM`, `MI`, `II`, `SR`) e endpoint bulk `/api/v1/disciplinas/resumo-mencao/bulk`.
- [x] Telas `/avaliacoes` e `/disciplinas/[id]/avaliacoes` com lançamento de notas, média ponderada e simulador de nota necessária.

---

## Módulo 4: Agenda Unificada [CONCLUÍDO]

### US05 - Agenda Diária e Semanal
- [x] Endpoint consolidado `/api/v1/agenda/resumo` integrando aulas da semana, provas vinculadas, cancelamentos, faltas registradas e tarefas priorizadas.
- [x] Tela `/agenda` com seletor de dias, seções separadas para atrasadas/hoje/amanhã, destaque de próxima aula e acompanhamento automático na virada do dia.

---

## Módulo 5: PWA, Performance, Temas & Confiabilidade [CONCLUÍDO]

### US06 - PWA Instalável e Navegação Mobile
- [x] Manifesto nativo (`app/manifest.ts`), ícones PWA e Service Worker (`public/sw.js`).
- [x] Navegação adaptativa (sidebar desktop + bottom navigation mobile) e gavetas acessíveis com Base UI.

### US07 - Cache Síncrono, Fuso Horário e Temas
- [x] Padronização temporal com `ZoneInfo("America/Sao_Paulo")` no backend e utilitários de data local no frontend.
- [x] Cache híbrido (`Map` + `localStorage`) com `useSyncExternalStore`, TTL, invalidação reativa e suporte a temas Claro/Escuro/Sistema.

### US08 - Configurações e Backup Transacional
- [x] Endpoints `/api/v1/backup/` (exportação `REPEATABLE READ`, conferência prévia e importação aditiva protegida por `If-Match`).
- [x] Página `/configuracoes` centralizando aparência e backup/recuperação JSON.
- [x] Pipelines de CI no GitHub Actions para Backend, Frontend e Documentação.

---

## Backlog Futuro (Fase 12+) [PLANEJADO]

### US09 - Gerenciamento de Projetos e Sprints (RF-007)
- [ ] Entidades `Projeto` e `Sprint`, geração automática de sprints encadeadas e vínculo com tarefas.

### US10 - Kanban Corporativo (RF-008)
- [ ] Board interativo por colunas de status (`TO_DO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`) integrado ao motor de priorização.

### US11 - Notificações Web Push e Offline Completo (RNF-005)
- [ ] Disparo de notificações via worker Arq + Redis para prazos críticos e alerta de limite de faltas.
- [ ] Suporte offline completo com fila persistente de mutações e resolução de conflitos.
