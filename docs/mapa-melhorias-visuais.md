# Minha Agenda — melhorias visuais

Recorte do mapa de melhorias de 06/09/2026. Escopo: apresentação, organização das telas, ergonomia e microinterações. O plano original é acompanhado pelo registro de implementação e pelas validações no navegador ao final deste documento. A validação em aparelhos físicos permanece pendente.

## 1. Base visual compartilhada

- Uniformizar tipografia, pesos, espaçamentos, raios, bordas e sombras a partir do padrão da tela Hoje.
- Manter superfícies neutras e usar cores acadêmicas como acentos discretos.
- Aumentar textos essenciais hoje apresentados em 10/11px e verificar contraste.
- Padronizar datas e números com `tabular-nums`.
- Completar a apresentação dos temas claro, escuro e sistema previstos na proposta original.

Resultado esperado: todas as telas parecem pertencer ao mesmo aplicativo.

## 2. App Shell e navegação

- Preservar a barra inferior flutuante e alinhar visualmente seletor de dias, FAB e conteúdo.
- Ajustar respiros e safe areas em telas pequenas e com teclado aberto.
- Tornar seleção, foco e toque consistentes na navegação.
- Esclarecer por títulos e apresentação a diferença entre a semana da Agenda e a grade de Horários.
- Indicar continuidade em áreas horizontais; evitar esconder universalmente a indicação de rolagem.

Resultado esperado: navegação legível e ações alcançáveis sem sobreposição de controles.

## 3. Hoje / Agenda diária

- Separar visualmente atrasadas, tarefas da data selecionada e amanhã.
- Apresentar muitas atrasadas em um resumo expansível, preservando a contagem.
- Destacar discretamente a aula atual ou próxima, com horário e sala.
- Reduzir o peso visual de aulas encerradas e tarefas concluídas.
- Alinhar rótulos e contadores às seções que representam.

Resultado esperado: identificar rapidamente o próximo compromisso e as pendências relevantes.

## 4. Tarefas

- Dar protagonismo à lista e reduzir o espaço ocupado por estatísticas.
- Simplificar a apresentação de busca e filtros.
- Uniformizar cards com o componente compartilhado da Agenda.
- Tornar tarefas sem prazo fáceis de encontrar na organização da tela.
- Explicar a prioridade quando exibida e reduzir o destaque de números secundários.

Resultado esperado: localizar, entender e concluir tarefas com pouca leitura e poucos movimentos.

## 5. Avaliações

- Reduzir densidade, bordas e excesso de badges nos cards.
- Diferenciar visualmente próxima avaliação, média atual e menção.
- Aumentar a área de toque para acessar avaliações e lançar notas.
- Substituir efeitos dependentes de hover por feedback imediato de toque.
- Padronizar títulos, números, espaçamento e cores com as outras telas.

Resultado esperado: resultados e próximos prazos aparecem em uma hierarquia clara.

## 6. Disciplinas e Semestres

- Em Disciplinas, destacar nome, horário/sala e situação das faltas.
- Reservar detalhes administrativos para uma apresentação secundária.
- Em Semestres, diferenciar ativo e encerrados com rótulos claros e acentos sutis.
- Tornar a apresentação de “todos” e “atual” inequívoca.
- Uniformizar cabeçalhos, filtros, cards e ações com a base visual.

Resultado esperado: telas acadêmicas mais leves, sem perder informações importantes.

## 7. Gavetas e formulários

- Migrar a apresentação dos formulários de disciplina, semestre e avaliação para a Bottom Sheet existente.
- Uniformizar cabeçalho, botão de fechar, campos, mensagens e rodapé de ações.
- Garantir áreas de toque de pelo menos 44×44px.
- Manter campo focado e ação principal acessíveis com o teclado virtual aberto.
- Preservar foco visível, leitura acessível e rolagem interna ao fazer a migração.

Resultado esperado: criação e edição com a mesma linguagem mobile em todo o app.

## 8. Microinterações e acabamento

- Padronizar resposta de pressão nos botões e cards.
- Usar movimento breve com sensação de mola, restrito a `transform` e `opacity`.
- Aplicar entrada suave em cascata às listas quando apropriado.
- Preservar o feedback elástico do check e evitar efeitos concorrentes.
- Respeitar movimento reduzido em todos os componentes migrados.
- Verificar títulos longos, aumento de texto, telas baixas e listas extensas.

Resultado esperado: resposta tátil consistente e animações discretas que não atrapalham a leitura.

## Sequência de implementação

1. Consolidar a base visual e os controles compartilhados.
2. Refinar Hoje e Tarefas.
3. Migrar Avaliações e seus formulários.
4. Migrar Disciplinas, Semestres e seus formulários.
5. Harmonizar Horários e revisar a navegação global.
6. Fazer a revisão final de microinterações, contraste, temas e aparelhos.

Os ajustes do shell e das gavetas acompanham cada tela migrada. Reutilizar os componentes atuais antes de criar novos.

## Limite deste recorte

Correções de API, cache, persistência, concorrência, offline, service worker, lint e CI continuam no mapa geral. Organização de seções e migração de gavetas envolvem interação de interface, mas não autorizam mudar regras de negócio. Contraste, fluidez e comportamento do teclado precisam de validação durante a implementação.


## Registro de implementação — 06/09/2026

Implementação incremental na branch `codex/pwa-reimaginacao`, sobre as alterações já existentes:

- Base: raios e tipografia compartilhados, números tabulares, textos pequenos ampliados, foco visível, controles de 44px e barras de rolagem disponíveis.
- Temas: seletor Claro/Escuro/Sistema, preferência local, aplicação antes da hidratação e variantes de cor coerentes com a preferência do sistema.
- Hoje: grupos separados de atrasadas, data selecionada e amanhã; mais de três atrasadas em resumo expansível com contagem; identificação de aula atual/próxima e encerrada.
- Tarefas: filtros nativos rotulados, filtro Sem prazo combinado com busca/contexto/status, explicação da prioridade e manutenção do card compartilhado. Estatísticas permanecem compactas no cabeçalho.
- Avaliações: superfícies neutras, média com maior hierarquia, menção identificada, próxima avaliação datada, ações ampliadas e remoção do brilho dependente de hover. A seleção Todos os Semestres mantém o rótulo e o conjunto selecionado coerentes.
- Disciplinas/Semestres: cards compartilhando a base, detalhes administrativos discretos, faltas em superfície secundária e estados Ativo/Encerrado explícitos.
- Formulários: semestre, disciplina e avaliação usam a Bottom Sheet existente, com bloqueio de fechamento durante envio, foco inicial, rolagem interna e rodapé aderente. O viewport visual acompanha a área disponível quando o teclado reduz a tela.
- Horários/navegação: títulos Agenda da semana e Grade de aulas distinguem as visões; rolagem horizontal permanece indicada; pressão e movimento reduzido harmonizados. O check conserva sua animação sem transformação concorrente do card inteiro.

Validação realizada: 21 testes de componentes passando, TypeScript sem erros e build de produção aprovado. Revisão no navegador em 375×812, 375×480 e 812×375, incluindo temas claro/escuro e gavetas de semestre/disciplina com rolagem e ações visíveis.

Limites da validação: API local indisponível durante a revisão no navegador; os fluxos com dados foram exercitados pelos testes existentes e novos, sem validação visual completa de listas extensas ou de avaliações reais. Teclado virtual, safe areas em aparelhos físicos, aumento de texto e medição exaustiva de contraste ainda precisam de validação em dispositivo. Não houve mudanças nos contratos de API, cache, offline, service worker ou regras de cálculo acadêmico.


### Complemento após iniciar o Docker

API, PostgreSQL e Redis confirmados em execução. Revisão com dados reais em 375×812: Agenda com oito pendências expansíveis; Avaliações com cinco disciplinas do semestre e seis na opção Todos; detalhe com notas existentes e abertura da gaveta Nova Avaliação; filtro Sem prazo com estado vazio; retorno à lista de tarefas e tema escuro; grade semanal com aulas e salas.

Corrigidos dois acabamentos identificados nessa revisão: o cabeçalho de Todos os Semestres não usa mais o nome do primeiro semestre, e o texto de aulas restantes na grade usa cor semântica para manter legibilidade com acentos acadêmicos escuros. O rótulo recebeu teste de regressão (falha reproduzida antes da correção). Nenhum registro acadêmico foi criado, editado ou excluído nessa inspeção.

A indisponibilidade da API descrita na rodada anterior foi superada. Permanecem os limites de validação em aparelhos físicos, teclado virtual e contraste exaustivo.
