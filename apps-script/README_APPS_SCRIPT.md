# Backend Apps Script — Google Sheets

Este backend expõe um Web App do Google Apps Script que opera nas abas de planilha descritas no README principal e fornece endpoints JSON para o front‑end.

## Passo a passo

1. Crie uma Planilha no Google Drive (nome livre) e adicione as abas:
   - `Projetos`, `TiposProjeto`, `ChecklistTemplates`, `Checklists`, `Assessorias`, `HistoricoStatus`.
2. Abra a planilha e vá em `Extensões > Apps Script` para criar um projeto vinculado.
3. Crie o arquivo `Code.gs` e copie o conteúdo de `apps-script/Code.gs` deste repositório.
4. Publique como Web App:
   - `Implantar > Implantar como aplicativo da Web`, selecione quem pode acessar (idealmente apenas usuários internos).
   - Copie a URL de execução (termina em `/exec`).
5. Configure o front‑end:
   - Crie `.env` na raiz do projeto com `VITE_APPS_SCRIPT_BASE_URL=<URL_DO_EXEC>`.
   - Reinicie o `npm run dev`.

## Rotas suportadas

- `GET route=projetos` — lista projetos; parâmetros opcionais `periodo=mes_atual`, `query`.
- `POST route=projetos` — cria projeto e gera protocolo.
- `POST route=projetos/mover` — move etapa do projeto.
- `GET route=tipos-projeto` — lista tipos de projeto.
- `POST route=tipos-projeto/create` — cria tipo de projeto.
- `GET route=assessorias` — lista assessorias.
- `POST route=assessorias/create` — cria assessoria.
- `GET route=checklist&projetoId={id}` — lista checklist do projeto.
- `POST route=checklist/generate` — gera checklist a partir do template do tipo.
- `POST route=checklist/update` — atualiza item da checklist.

## Observações

- A geração de protocolo usa prefixo do ano e sequencial com 6 dígitos.
 - O filtro de mês atual utiliza o campo `criado em`.
- Retornos são sempre JSON sem cabeçalhos adicionais (ContentService).
- Para mais detalhes sobre o uso de Sheets via Apps Script, consulte a documentação oficial do Google [Apps Script Sheets](https://developers.google.com/apps-script/guides/sheets?hl=pt-br).