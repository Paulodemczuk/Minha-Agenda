# Registro de Decisões Arquiteturais (ADR) - Minha Agenda

* **Autor:** Paulo
* **Status:** Ativo
* **Última Atualização:** 2026-07-09

## Contexto Geral das Escolhas

Este documento centraliza as decisões de arquitetura e tecnologia tomadas para o ecossistema "Minha Agenda".

O principal critério para a escolha da stack tecnológica foi encontrar o equilíbrio entre:
1. **Prática e Aprendizado:** Escolher tecnologias modernas e amplamente utilizadas no mercado de nível sênior para praticar conceitos avançados de engenharia (como tipagem estática, testes automatizados e Clean Architecture).
2. **Best Fit (Melhor Ajuste para o Contexto):** Escolher ferramentas que resolvam os problemas de concorrência, latência e portabilidade do ecossistema de forma eficiente e sem complexidade excessiva desnecessária.

---

## 1. Persistência e Processamento em Segundo Plano

### Decisão
Utilizar **SQLAlchemy 2.0 (Type-Annotated) + Pydantic v2** para persistência e **Arq + Redis** para execução de tarefas em segundo plano (background tasks).

### Justificativa: Prática e Best Fit
* **Prática:** O uso de SQLAlchemy moderno e Pydantic separados força a prática de Clean Architecture (desacoplamento total entre o modelo físico do banco de dados e os schemas de validação da API HTTP).
* **Best Fit:** Evitamos o SQLModel pela lentidão em atualizar suas dependências internas. O Arq foi escolhido por ser um executor de filas assíncrono muito mais leve e simples do que o Celery para o escopo do MVP, aproveitando o Redis que já será usado para cache.

---

## 2. Framework Backend e Estilo Arquitetural

### Decisão
Utilizar **FastAPI** estruturado sob princípios de camadas lógicas (Clean Architecture).

### Justificativa: Prática e Best Fit
* **Prática:** A organização em camadas (API/Rotas, Services/Regras de Negócio e Repositories/Dados) garante que as regras de negócio fiquem isoladas das bibliotecas de transporte HTTP e do banco de dados, facilitando a escrita de testes unitários isolados.
* **Best Fit:** O FastAPI provê alto desempenho assíncrono nativo e gera automaticamente a documentação OpenAPI (Swagger), o que acelera a integração com o frontend.

---

## 3. Isolamento de Ambiente de Desenvolvimento

### Decisão
Utilizar **Docker e Docker Compose** para gerenciar a infraestrutura local (PostgreSQL, Redis e a API Backend).

### Justificativa: Prática e Best Fit
* **Prática:** Configurar containers ajuda a praticar infraestrutura como código (IaC) e orquestração básica de serviços locais.
* **Best Fit:** Garante que o banco de dados e o Redis rodem com as exatas mesmas versões e configurações no desenvolvimento e no futuro deploy, evitando problemas de compatibilidade e dispensando a necessidade de instalar serviços pesados na máquina host local.
