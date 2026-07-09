# Minha Agenda

O **Minha Agenda** é um ecossistema de organização pessoal focado em centralizar o calendário de compromissos, prazos acadêmicos e metas de projetos profissionais em um painel diário priorizado.

O projeto foi construído sob uma arquitetura desacoplada onde toda a lógica matemática e de cálculo (média final acadêmica, simulações de notas, priorização por score de urgência e datas de sprints) reside estritamente no Backend (API FastAPI), enquanto os clientes atuam puramente como interfaces de exibição e entrada de dados.

---

## Stack Tecnológica

O projeto utiliza ferramentas modernas voltadas para alto desempenho, facilidade de testes e isolamento de ambiente:

* **Backend:** Python 3.11+ com FastAPI (assíncrono nativo).
* **Banco de Dados & ORM:** PostgreSQL com SQLAlchemy 2.0 (Type-Annotated) para persistência e Pydantic v2 para validação de esquemas de API.
* **Tarefas em Segundo Plano:** Arq + Redis para envio assíncrono de notificações Web Push.
* **Frontend Web:** Next.js (React) estilizado com TailwindCSS e estruturado como Progressive Web App (PWA).
* **Infraestrutura:** Docker e Docker Compose para isolamento do ambiente local de desenvolvimento.

---

## Guia de Documentação

A documentação do ecossistema está mantida diretamente na pasta `docs/` e serve como especificação viva:

* **[Especificação de Requisitos](docs/requisitos.md):** Regras de negócio do MVP, incluindo controle de faltas, notas preditivas, motor de priorização por Score de Urgência e lógica de Sprints.
* **[Roadmap de Desenvolvimento](docs/roadmap.md):** Roteiro macro de entrega dividido em 9 fases claras com critérios de aceite e portões de transição.
* **[Backlog de Engenharia](docs/backlog.md):** Lista de tarefas técnicas detalhadas por fatias (Banco de Dados, Backend e Frontend) para implementação inicial.
* **[Decisões Arquiteturais](docs/decisoes_arquitetura.md):** Registro detalhado da escolha de stack sob a ótica de Prática e *Best Fit*.

---

## Como Executar o Projeto Localmente

*(As instruções de inicialização de containers locais com Docker Compose e variáveis de ambiente serão documentadas nesta seção durante a **Fase 4: Infraestrutura, CI & Setup Local**)*.
