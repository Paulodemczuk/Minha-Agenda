# Configurações e Confiabilidade para o Uso Diário

Este documento descreve o módulo de configurações, o fluxo transacional de backup/recuperação, o registro de faltas por aula e os mecanismos de confiabilidade do cliente no uso diário.

## Configurações

A página `/configuracoes` reúne preferências de aparência e exportação/importação de dados.
O acesso fica na engrenagem do cabeçalho e na barra lateral do desktop.
A preferência de tema é aplicada globalmente em todas as páginas da aplicação.

## Backup e Recuperação

* Exportação manual em JSON, formato versão 1, com timestamp de exportação.
* Inclui semestres, disciplinas, avaliações/notas, tarefas, feriados, cancelamentos e faltas por aula. Não inclui preferências nem rascunhos locais do navegador.
* A leitura ocorre em transação com isolamento `REPEATABLE READ, READ ONLY`, garantindo snapshot consistente entre todas as coleções.
* A importação recupera apenas IDs ausentes e preserva os registros existentes.
* Arquivos incompatíveis, vínculos ausentes, IDs repetidos, números não finitos e estados de faltas inconsistentes são rejeitados antes de gravar.
* A conferência prévia apresenta registros novos, existentes e conflitos. Diferenças nos dados existentes ou duplicidade de chaves naturais bloqueiam a importação.
* Um token SHA-256 vincula a conferência ao arquivo e ao estado atual do banco via cabeçalho `If-Match`. Se houver mudança entre conferir e confirmar, é necessário conferir novamente.
* A gravação é transacional com `LOCK TABLE ... IN SHARE ROW EXCLUSIVE MODE`: qualquer falha desfaz a importação inteira.
* Limites: arquivo de até 5 MB e até 10 mil registros por coleção.

Para recuperar: abra **Configurações**, selecione o arquivo JSON, confira a tabela de resumo e confirme. Se existirem conflitos, preserve os dois conjuntos e investigue as diferenças; o fluxo não realiza substituição ou exclusão em massa.

Esta exportação complementa (mas não substitui) backups automáticos do provedor PostgreSQL.

## Faltas por Aula

* A tabela `faltas_aulas` armazena disciplina, data, quantidade de horas e timestamp de criação.
* Uma restrição única por `(disciplina_id, data)` combinada a bloqueio pessimista da disciplina (`SELECT ... FOR UPDATE`) impede que tentativas repetidas ou concorrentes somem a mesma falta duas vezes.
* O total de horas já existente na disciplina é preservado sem presumir datas retroativas.
* Faltas datadas podem ser desfeitas pelo painel da aula, estornando exatamente as horas originais registradas mesmo que a carga por encontro da disciplina tenha sido alterada depois.
* Cancelar uma aula remove sua falta datada e devolve as horas na mesma transação. Uma aula cancelada bloqueia novos registros de falta para aquela data.
* A edição manual do total de faltas não permite reduzir o valor abaixo da soma das faltas ainda registradas por aula.

## Retomada, Virada do Dia e Resiliência no Frontend

* O aplicativo revalida os dados ao retornar para uma tela visível, com intervalo mínimo de 30 segundos para evitar consultas repetidas por eventos próximos de foco/visibilidade.
* A virada do dia é verificada periodicamente enquanto a tela está visível e no retorno ao app. Na Agenda, a visão **Hoje** acompanha a nova data automaticamente; datas selecionadas manualmente são preservadas.
* A Grade exibe estado de carregamento desde a consulta de semestres e trata falhas de rede com ação explícita de **Tentar novamente**, descartando respostas fora de ordem.
* Novas tarefas preservam rascunho localmente no navegador até o envio bem-sucedido ou descarte explícito.

## Contratos de API

| Método e caminho (prefixo `/api/v1`) | Comportamento |
| --- | --- |
| `GET /backup/` | Exporta o snapshot JSON |
| `POST /backup/conferir` | Valida o JSON e devolve contagens, conflitos e token |
| `POST /backup/importar` | Recupera registros ausentes; exige o token no cabeçalho `If-Match` |
| `GET /faltas/?semestre_id=...` | Lista faltas datadas, com filtro opcional por semestre |
| `POST /faltas/` | Registra falta idempotente por disciplina/data e devolve totais atuais |
| `DELETE /faltas/{disciplina_id}/{data}` | Desfaz a falta datada, sem duplicar estorno |

## Notas de Publicação

* Ao atualizar ambientes em produção, publicar o backend antes do frontend (os controles de faltas por aula e backup dependem dos novos contratos).
* A migração `falta_por_aula` depende de `8025399ff988` e adiciona exclusivamente a tabela `faltas_aulas`, sem alterar totais acadêmicos existentes.
