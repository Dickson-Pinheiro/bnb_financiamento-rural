# BNB — Sistema de Financiamento Rural

Documentação funcional e técnica para o sistema de cadastro, pré‑análise e acompanhamento de projetos rurais com integração ao WhatsApp e armazenamento em Google Sheets.

## Objetivo

- Centralizar a entrada de projetos trazidos por projetistas (técnicos agrícolas), gerar protocolo, comunicar via WhatsApp e conduzir a pré‑análise com checklist por tipo de projeto.
- Organizar o ciclo de vida em um kanban com etapas bem definidas.
- Utilizar exclusivamente Google Sheets como banco de dados, com deploy em Google Apps Script.

## Fluxo do Sistema

### Etapa 1 — Entrada do Projeto

1. Receber a pasta do projetista e inserir no sistema os dados gerais do projeto:
   - `Cliente (nome completo)`
   - `Telefone`/`WhatsApp`
   - `Valor solicitado`
   - `Programa de financiamento` (ex.: FNE Verde Sol)
   - `Tipo de projeto` (usado para checklist)
   - `Empresa de assessoria / Projetista` (com contato WhatsApp)
2. Ao salvar, abrir um modal de confirmação exibindo os dados. Somente após confirmar é feito o cadastro efetivo.
3. Na confirmação, gerar um `Número de Protocolo` com prefixo do ano atual (ver seção "Geração de Protocolo").
4. Oferecer opções para comunicar o projetista:
   - `Copiar mensagem` (template WhatsApp)
   - `Abrir WhatsApp` em nova aba com o texto pré‑formatado e o contato cadastrado.

### Etapa 2 — Pré‑análise e Checklist

1. Pesquisar por `nome do cliente` ou `protocolo` para abrir os dados do projeto.
2. Clicar em `Gerar Checklist` para aquele projeto conforme o seu `tipo de projeto` (lista pré‑definida por tipo). Confirmar a geração.
3. Exibir `Mensagem de sucesso` da geração da checklist.
4. Renderizar a `Checklist` do projeto (instância própria com campos daquele tipo). 
5. Marcar os documentos entregues (check) e manter pendentes desmarcados.
6. Quando todos os itens estiverem marcados, habilitar `Concluir tarefa`.
7. Exibir `Feedback de tarefa concluída`.
8. Se faltar qualquer documento, bloquear a conclusão.
9. Disponibilizar `Enviar pendências ao projetista`: abrir modal com template WhatsApp listando os itens faltantes; permitir `Copiar` ou `Abrir WhatsApp` já com o contato da assessoria e a mensagem formatada.

## Templates de WhatsApp

### Nova Solicitação Recebida (exemplo)

```
📩 Nova Solicitação Recebida, parceiros da Infinity Consultoria!
👨‍🌾 Cliente: Dickson Pinheiro de Medeiros
📎 Solicitação: Investimento (FNE Verde Sol)
📌 Protocolo: 1025743659
🚀 A solicitação foi registrada na data de segunda-feira, 20 de outubro de 2025 e seguirá para pré-análise.
```

### Projeto Devolvido (pendências) — exemplo

```
⚠️ *Projeto Devolvido* para resolução de pendências, parceiros da _Infinity Consultoria_
👨‍🌾 Cliente: *Dickson Pinheiro de Medeiros*
📎 Solicitação: *Investimento* _(FNE Verde Sol)_
📌 Protocolo: *1025743659*
📌 Por gentileza, verificar as seguintes ocorrências:
1️⃣ *Ovos:* Trazer bandeja com 24 unidades.
_⚡ O andamento deste projeto depende do envio das pendências pela assessoria. Qualquer atraso impactará diretamente no prazo de análise._
```

### Placeholders e link para WhatsApp

- Placeholders sugeridos: `{cliente}`, `{solicitacao}`, `{programa}`, `{protocolo}`, `{data_registro}`, `{pendencias}`.
- Link para abrir conversa no WhatsApp Web/Mobile: `https://wa.me/{DDD+numero}?text={mensagem_url_encoded}`.
  - Ex.: `https://wa.me/5588999999999?text=%F0%9F%93%A9%20Nova%20Solicita%C3%A7%C3%A3o...`

## Kanban de Projetos

- Colunas sugeridas:
  - `Entrada` → projeto cadastrado e comunicado ao projetista
  - `Pré-análise` → checklist gerada e em conferência
  - `Pendências enviadas` → aguardando documentos da assessoria
  - `Análise BNB` → documentação completa enviada ao banco
  - `Aprovado`
  - `Reprovado`
  - `Assinatura`
  - `Desembolso`
- Movimentação controlada por regras (ver "Regras de UI e validações").

## Requisitos Funcionais

- Cadastro e confirmação de projeto com geração de protocolo.
- Pesquisa por `nome do cliente` ou `protocolo`.
- Geração de checklist por tipo de projeto (cada projeto possui sua própria instância de checklist).
- Marcação de documentos entregues; bloqueio de conclusão se houver pendências.
- Envio de pendências ao projetista via WhatsApp com template markdown.
- CRUD de `Tipos de projeto` e seus `documentos requeridos`.
- CRUD de `Empresas de assessoria / Projetistas` (inclui contatos, WhatsApp, nome fantasia/razão social).
- Visualização no formato de `kanban` com etapas do projeto.
- Filtro por período: por padrão, listar o `mês atual` (com opção de alterar intervalo).

## Requisitos Técnicos

- Front‑end: `React`, `TypeScript`, `Vite`.
- Banco de dados: somente `Google Sheets`.
- Deploy: exclusivamente em `Google Apps Script` (HTML Service / Web App).
- Integração: front‑end consome endpoints publicados pelo Apps Script que leem/escrevem nas planilhas.

## Limitações

- Deploy apenas em Google Apps Script.
- Persistência apenas em Google Sheets (sem uso de bancos externos).

## Modelo de Dados (Google Sheets)

Abas sugeridas e colunas mínimas:

1. `Projetos`
   - `id` (auto)
   - `protocolo` (string, prefixo ano + sequencial)
   - `cliente_nome`
   - `cliente_whatsapp`
   - `telefone`
   - `valor_solicitado`
   - `programa`
   - `tipo_projeto_id`
   - `assessoria_id`
   - `etapa_kanban`
   - `status` (ativo, concluído, reprovado, etc.)
   - `data_criacao`
   - `data_ultima_atualizacao`

2. `TiposProjeto`
   - `id`
   - `nome`
   - `descricao`

3. `ChecklistTemplates`
   - `id`
   - `tipo_projeto_id`
   - `documento_nome`
   - `descricao`

4. `Checklists` (instâncias por projeto)
   - `id`
   - `projeto_id`
   - `documento_nome`
   - `status` (pendente, entregue, inválido)
   - `observacao`
   - `data_atualizacao`

5. `Assessorias`
   - `id`
   - `nome`
   - `whatsapp`
   - `email`
   - `responsavel`

6. `HistoricoStatus`
   - `id`
   - `projeto_id`
   - `de`
   - `para`
   - `data_movimentacao`
   - `usuario`

## Geração de Protocolo

- Formato: `{AAAA}{sequencial}` ou `{AAAA}{MM}{sequencial}`.
- Prefixo do ano atual (ex.: `2025`).
- `sequencial`: buscar último valor na planilha `Projetos` e incrementar; se inexistente, iniciar em `000001`.
- Garantir unicidade com verificação antes de gravar.

## Regras de UI e Validações

- `Modal de confirmação` obrigatório antes do cadastro efetivo do projeto.
- `Concluir tarefa` só habilita quando `todos os itens` da checklist estiverem `entregues`.
- `Enviar pendências ao projetista` lista automaticamente os itens com `status = pendente`.
- `Pesquisa` deve aceitar parte do nome e protocolo completo.
- `Filtro por período`: por padrão, mês atual (`primeiro dia` → `último dia`), com controle de data para alterar o intervalo.
- `Kanban`: impedir mover para `Análise BNB` sem checklist completa; impedir `Concluir` se houver pendências.

## CRUDs Necessários

### Tipos de Projeto
- Listar, criar, editar, remover tipos.
- Definir documentos obrigatórios por tipo via `ChecklistTemplates`.

### Empresas de Assessoria / Projetistas
- Listar, criar, editar, remover empresas.
- Campos: `nome`, `responsavel`, `whatsapp`, `email`.

## Integração com Google Apps Script

Endpoints sugeridos (HTTP do Web App):

- `POST /projetos` — cria projeto, gera protocolo, retorna payload e mensagem WhatsApp.
- `GET /projetos?query=` — busca por nome/protocolo.
- `POST /projetos/{id}/checklist` — gera checklist instanciada pelo tipo.
- `GET /projetos/{id}/checklist` — lista itens da checklist.
- `PATCH /projetos/{id}/checklist` — atualiza status dos documentos.
- `POST /projetos/{id}/pendencias/whatsapp` — retorna template com pendências.
- `GET /tipos-projeto` / `POST /tipos-projeto` / `PATCH /tipos-projeto/{id}` / `DELETE /tipos-projeto/{id}`.
- `GET /assessorias` / `POST /assessorias` / `PATCH /assessorias/{id}` / `DELETE /assessorias/{id}`.

Segurança:
- Publicar como Web App com acesso restrito (usuários internos) quando possível.
- Validar e sanitizar entradas; limitar edição a endpoints específicos.

## Estrutura do Projeto (React + TS + Vite)

Componentes/Páginas-chave:
- `CadastroProjetoPage` — formulário, modal confirmação, geração de protocolo, botões de WhatsApp.
- `PesquisaPage` — busca por nome/protocolo, abrir detalhes.
- `ChecklistPage` — gerar/visualizar checklist, marcar documentos, concluir tarefa, enviar pendências.
- `KanbanPage` — visualizar e mover projetos entre etapas (com regras).
- `CRUDTiposProjetoPage` — gerenciar tipos e documentos.
- `CRUDAssessoriasPage` — gerenciar empresas de assessoria.

Estados/Modelos (TS):
- `Projeto`: id, protocolo, cliente, whatsapp, valor, programa, tipoProjetoId, assessoriaId, etapaKanban, status, datas.
- `ChecklistItem`: id, projetoId, documentoNome, status, observacao, dataAtualizacao.
- `TipoProjeto`: id, nome, descricao.
- `Assessoria`: id, nome, responsavel, whatsapp, email.

Integração:
- Serviço `api` que chama os endpoints do Apps Script.
- Utilizar `wa.me` para abrir WhatsApp com `encodeURIComponent` do texto.

## Critérios de Aceite

- Modal de confirmação antes do cadastro efetivo.
- Protocolo gerado com prefixo do ano e único.
- Mensagem de `Nova Solicitação` copiável e com link de WhatsApp funcional.
- Checklist gerada por tipo e instanciada por projeto.
- Bloqueio de conclusão se existirem pendências.
- Template de `Projeto Devolvido` com lista de pendências e link de WhatsApp funcional.
- Kanban com regras de transição implementadas.
- Filtro por período exibindo mês atual por padrão.

## Roadmap Inicial

1. Modelagem das planilhas (abas e colunas) e criação no Google Sheets.
2. Configuração do Apps Script com endpoints mínimos de CRUD.
3. Scaffold do front‑end (React + TS + Vite) e serviço de API.
4. Implementação do cadastro com modal e geração de protocolo.
5. Integração WhatsApp (copiar/abrir link) com templates.
6. Implementação da pesquisa e detalhes do projeto.
7. Geração e operações da checklist por tipo.
8. Kanban com regras de transição.
9. CRUDs de Tipos de Projeto e Assessorias.
10. Filtros por período e refinamentos de UX.