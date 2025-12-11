# Integração com Google Sheets e Apps Script

Este guia mostra como:
- Modelar as abas da planilha no Google Sheets.
- Configurar o backend no Google Apps Script (Web App).
- Conectar o front‑end (Vite + React + TS) via variável de ambiente.
- Testar as rotas e entender o fluxo de dados.

## Pré-requisitos

- Conta Google com acesso ao Google Drive e Google Sheets.
- Permissão para publicar um Apps Script como Web App.
- Node.js instalado (para rodar o front‑end).
- URL de execução do Apps Script (termina em `/exec`) após publicação.

---

## 1) Criar a Planilha no Google Sheets

Crie uma nova planilha no Google Drive e adicione as abas abaixo com os cabeçalhos mínimos:

1. `Projetos`
   - `id`, `protocolo`, `cliente_nome`, `cliente_whatsapp`, `telefone`, `valor_solicitado`, `programa`, `tipo_projeto_id`, `assessoria_id`, `etapa_kanban`, `status`, `data_criacao`, `data_ultima_atualizacao`

2. `TiposProjeto`
   - `id`, `nome`, `descricao`

3. `ChecklistTemplates`
   - `id`, `tipo_projeto_id`, `documento_nome`, `descricao`

4. `Checklists` (instâncias por projeto)
   - `id`, `projeto_id`, `documento_nome`, `status`, `observacao`, `data_atualizacao`

5. `Assessorias`
   - `id`, `nome`, `whatsapp`, `email`, `responsavel`

6. `HistoricoStatus`
   - `id`, `projeto_id`, `de`, `para`, `data_movimentacao`, `usuario`

Observações:
- Mantenha exatamente estes nomes de abas e cabeçalhos para compatibilidade com o backend (`apps-script/Code.gs`).
- Você pode adicionar colunas extras depois; se fizer isso, ajuste o Apps Script conforme necessário.

---

## 2) Configurar o Apps Script (Backend)

1. Abra a planilha e vá em `Extensões > Apps Script` para criar um projeto vinculado.
2. No editor do Apps Script:
   - Crie o arquivo `Code.gs`.
   - Copie o conteúdo do arquivo `apps-script/Code.gs` deste repositório.
3. Salve o projeto.

### Publicar como Web App

- Vá em `Implantar > Implantar como aplicativo da Web`.
- Selecione quem pode acessar (idealmente apenas usuários internos).
- Confirme e copie a **URL de execução** (termina com `/exec`), por exemplo:
  - `https://script.google.com/macros/s/.../exec`

Essa URL será usada pelo front‑end.

---

## 3) Configurar o Front‑end para chamar o Web App

Este projeto usa uma variável de ambiente para a base das requisições:

- Edite/crie na raiz do projeto o arquivo `.env` com:
  - `VITE_APPS_SCRIPT_BASE_URL=<URL_DO_EXEC>`

Referência:
- Há um arquivo exemplo `.env.example` no repositório.
- O serviço de API (`src/services/api.ts`) está pronto para usar essa base e enviar/receber JSON com o parâmetro `route`.

Reinicie o servidor de desenvolvimento depois de alterar `.env`.

```bash
npm run dev
```

---

## 4) Entendendo as Rotas (Apps Script)

O backend foi estruturado para receber um parâmetro `route` e, em alguns casos, `payload`:

- `GET route=projetos` — lista projetos; parâmetros opcionais `periodo=mes_atual`, `query`.
- `POST route=projetos` — cria projeto e gera protocolo.
- `POST route=projetos/mover` — move etapa do projeto (Kanban).
- `GET route=tipos-projeto` — lista tipos de projeto.
- `POST route=tipos-projeto/create` — cria tipo de projeto.
- `GET route=assessorias` — lista assessorias.
- `POST route=assessorias/create` — cria assessoria.
- `GET route=checklist&projetoId={id}` — lista checklist de um projeto.
- `POST route=checklist/create` — gera checklist instanciada (com base no tipo do projeto).
- `POST route=checklist/update` — atualiza um item da checklist (status/observação).

O `src/services/api.ts` já está preparado para usar essas rotas.

---

## 5) Fluxo de Dados com as Páginas

- `CadastroProjetoPage`: cria projetos (`route=projetos`) e recebe protocolo; integra com WhatsApp (template).
- `PesquisaPage`: busca por parte do nome do cliente ou protocolo (`route=projetos&query=`).
- `ChecklistPage`: gera checklist, lista itens e atualiza status (`route=checklist/create`, `route=checklist`, `route=checklist/update`).
- `KanbanPage`: lista projetos do mês atual e move etapas (`route=projetos&periodo=mes_atual`, `route=projetos/mover`).
- `CRUDTiposProjetoPage`: lista e cria tipos (`route=tipos-projeto`, `route=tipos-projeto/create`).
- `CRUDAssessoriasPage`: lista e cria assessorias (`route=assessorias`, `route=assessorias/create`).

---

## 6) Testes e Verificação

- Após publicar o Web App e configurar `.env`, abra o front‑end:
  - `http://localhost:5173/` (ou a porta informada no terminal).
- Verifique cada página:
  - Cadastro: criar um projeto e conferir se aparece na planilha.
  - Pesquisa: buscar pelo protocolo ou nome parcial.
  - Checklist: gerar itens e marcar como entregues.
  - Kanban: mover entre colunas e confirmar atualização na planilha.
  - Tipos/Assessorias: criar e listar registros.

---

## 7) Segurança e Boas Práticas

- Publique o Web App com acesso restrito quando possível.
- Valide e sanitize entradas (Apps Script): evite injeções, valide tipos e formatos.
- Controle de versões: se alterar cabeçalhos/abas, mantenha um changelog.
- Backups: faça cópias periódicas da planilha.
- Limites do Apps Script: atenção a cotas e limites diários do serviço.

---

## 8) Solução de Problemas

- “Erro de rede” no front‑end:
  - Verifique se `VITE_APPS_SCRIPT_BASE_URL` está correto e termina em `/exec`.
  - Confirme que o Web App está publicado e não “rascunho”.
- “Resposta não é um array”:
  - O front‑end tem checagens defensivas, mas garanta que o Apps Script retorna JSON no formato esperado (listas como arrays).
- “Permissão negada”:
  - Ajuste quem pode acessar o Web App na implantação.
- “Dados não aparecem na planilha”:
  - Confira os nomes das abas e cabeçalhos; devem coincidir com `apps-script/Code.gs`.

---

## 9) Referências no Repositório

- Backend Apps Script:
  - `apps-script/Code.gs` — código do servidor (rotas e integração).
  - `apps-script/README_APPS_SCRIPT.md` — guia rápido de implantação.
- Front‑end:
  - `src/services/api.ts` — cliente HTTP para o Web App (rotas e payloads).
  - `src/types.ts` — interfaces dos modelos (`Projeto`, `ChecklistItem`, `TipoProjeto`, `Assessoria`).
  - `src/utils/whatsapp.ts` — utilitário para abrir conversas com mensagem formatada.
  - Páginas em `src/pages/*` — UI para cada funcionalidade.

---

## 10) Próximos Passos (opcionais)

- Regras de Kanban no backend (impedir avanço sem checklist completa).
- Templates de pendências direto por WhatsApp (com markdown).
- Logs em `HistoricoStatus` para cada movimentação.
- Validar período na listagem: mês atual por padrão, com intervalo configurável.

---

## 11) Deploy do Front‑end no Apps Script (HTML Service)

Para servir o React diretamente pelo Apps Script:

- Instale o plugin de single‑file:
  - `npm i -D vite-plugin-singlefile`
- Ajuste `vite.config.ts` para incluir o plugin e embutir JS/CSS em um único HTML (já configurado neste projeto).
- Execute o build:
  - `npm run build`
- Abra `dist/index.html` e copie seu conteúdo.
- No projeto do Apps Script (vinculado à planilha), crie um arquivo `index.html` e cole o conteúdo copiado.
  - Alternativamente, use o arquivo `apps-script/index.html` deste repositório e cole o build nele.
- Em `Code.gs`, o `doGet` já está configurado para servir `index.html` quando não houver `route`.
- Publique novamente como Web App.

Uso combinado API + UI:
- Chamadas da UI ao backend continuam usando `?route=...` no mesmo Web App.
- Acessar a URL raiz do Web App sem parâmetros abrirá a UI.