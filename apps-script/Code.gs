// objeto SHEETS (ajuste o nome da aba aqui, se necessário)
var SHEETS = {
  projetos: 'Projetos',
  // Alinhe com o nome exato da aba na planilha:
  tiposProjeto: 'Tipos de Projeto',
  checklistTemplates: 'ChecklistTemplates',
  checklists: 'Checklists',
  assessorias: 'Assessorias',
  usuarios: 'Usuarios',
  historico: 'HistoricoStatus',
  comentarios: 'Comentarios',
}

// Cabeçalhos esperados para cada aba
var EXPECTED = {
  Projetos: [
    'id','protocolo','cliente_nome','cliente_whatsapp','telefone','valor_solicitado','programa',
    'tipo_projeto_id','assessoria_id','etapa_kanban','status','criado em','atualizado em'
  ],
  TiposProjeto: ['id','nome','descricao','criado em','atualizado em'],
  ChecklistTemplates: ['id','tipo_projeto_id','documento_nome','descricao','criado em','atualizado em'],
  Checklists: ['id','projeto_id','documento_nome','status','observacao','data_atualizacao','criado em','atualizado em'],
  Assessorias: ['id','nome','whatsapp','email','responsavel','criado em','atualizado em'],
  Usuarios: ['id','email','username','password','nome','criado em','atualizado em'],
  HistoricoStatus: ['id','projeto_id','de','para','data_movimentacao','usuario','criado em','atualizado em'],
  Comentarios: ['id','projeto_id','usuario_id','usuario_nome','texto','criado em','atualizado em'],
}

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON)
}

function ensureSheet(name) {
  // Tenta obter a planilha vinculada; faz fallback e permite configuração via propriedade
  var ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.getActive()
  if (!ss) {
    var id = (PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') || '').trim()
    if (id) {
      try { ss = SpreadsheetApp.openById(id) } catch (e) {}
    }
  }
  if (!ss) {
    throw new Error('Nenhuma planilha ativa vinculada. Defina SPREADSHEET_ID em Propriedades do Script ou vincule este projeto a uma planilha.')
  }
  var sheet = ss.getSheetByName(name)
  if (!sheet) sheet = ss.insertSheet(name)
  return sheet
}

function getExpectedHeadersForName(name) {
  if (name === SHEETS.projetos) return EXPECTED.Projetos
  if (name === SHEETS.tiposProjeto) return EXPECTED.TiposProjeto
  if (name === SHEETS.checklistTemplates) return EXPECTED.ChecklistTemplates
  if (name === SHEETS.checklists) return EXPECTED.Checklists
  if (name === SHEETS.assessorias) return EXPECTED.Assessorias
  if (name === SHEETS.usuarios) return EXPECTED.Usuarios
  if (name === SHEETS.historico) return EXPECTED.HistoricoStatus
  if (name === SHEETS.comentarios) return EXPECTED.Comentarios
  return null
}

// Garante a existência de um usuário padrão admin
function ensureDefaultAdminUser() {
  ensureHeaders(SHEETS.usuarios, EXPECTED.Usuarios)
  var all = readSheet(SHEETS.usuarios)
  var exists = false
  for (var i = 0; i < all.length; i++) {
    var u = all[i]
    if (String(u.email) === 'admin@example.com' || String(u.username) === 'admin') {
      exists = true
      break
    }
  }
  if (!exists) {
    var now = new Date().toISOString()
    writeRow(SHEETS.usuarios, {
      id: Utilities.getUuid(),
      email: 'admin@example.com',
      username: 'admin',
      password: 'admin123',
      nome: 'Administrador',
      'criado em': now,
      'atualizado em': now,
    })
  }
}

function ensureHeaders(name, headers) {
  var sheet = ensureSheet(name)
  var range = sheet.getDataRange()
  var values = range.getNumRows() > 0 ? range.getValues() : []
  if (values.length === 0) {
    sheet.appendRow(headers)
    return true
  }
  var current = values[0] || []
  var hasAny = current.some(function (v) { return v && String(v).trim().length > 0 })
  if (!hasAny) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers])
    return true
  }
  // Se já existem cabeçalhos, adiciona os ausentes ao final
  var missing = []
  for (var i = 0; i < headers.length; i++) {
    var h = headers[i]
    var found = false
    for (var j = 0; j < current.length; j++) {
      if (String(current[j]) === String(h)) { found = true; break }
    }
    if (!found) missing.push(h)
  }
  if (missing.length > 0) {
    var newHeaders = current.concat(missing)
    sheet.getRange(1, 1, 1, newHeaders.length).setValues([newHeaders])
    return true
  }
  return false
}

function readSheet(name) {
  var sheet = ensureSheet(name)
  var values = sheet.getDataRange().getValues()
  if (values.length === 0) return []
  var headers = values[0]
  var rows = values.slice(1)
  return rows.map(function (row) {
    var obj = {}
    for (var i = 0; i < headers.length; i++) obj[headers[i]] = row[i]
    return obj
  })
}

// Remove colunas legadas na aba Projetos que duplicam os timestamps
function pruneLegacyDateColumnsForProjetos() {
  var sheet = ensureSheet(SHEETS.projetos)
  var range = sheet.getDataRange()
  var rows = range.getNumRows()
  if (rows === 0) return false
  var headers = range.getValues()[0]
  var colsToDelete = []
  for (var i = 0; i < headers.length; i++) {
    var h = String(headers[i])
    if (h === 'data_criacao' || h === 'data_ultima_atualizacao') {
      colsToDelete.push(i + 1) // 1-based index
    }
  }
  colsToDelete.sort(function (a, b) { return b - a })
  for (var j = 0; j < colsToDelete.length; j++) {
    sheet.deleteColumn(colsToDelete[j])
  }
  return colsToDelete.length > 0
}

function writeRow(name, obj) {
  var sheet = ensureSheet(name)
  var range = sheet.getDataRange()
  var headers = range.getNumRows() > 0 ? range.getValues()[0] : null
  var headersBlank = !headers || headers.length === 0 || headers.every(function (v) { return !String(v || '').trim().length })
  if (headersBlank) {
    var expected = getExpectedHeadersForName(name)
    if (expected && expected.length) {
      sheet.getRange(1, 1, 1, expected.length).setValues([expected])
      headers = expected
    } else {
      headers = Object.keys(obj)
      sheet.appendRow(headers)
    }
  }
  var row = headers.map(function (h) { return obj[h] !== undefined ? obj[h] : '' })
  sheet.appendRow(row)
  return obj
}

function updateRows(name, predicate, updater) {
  var sheet = ensureSheet(name)
  var values = sheet.getDataRange().getValues()
  if (values.length < 2) return []
  var headers = values[0]
  var updated = []
  for (var r = 1; r < values.length; r++) {
    var rowObj = {}
    for (var c = 0; c < headers.length; c++) rowObj[headers[c]] = values[r][c]
    if (predicate(rowObj)) {
      var newObj = updater(rowObj)
      for (var c2 = 0; c2 < headers.length; c2++) values[r][c2] = newObj[headers[c2]]
      updated.push(newObj)
    }
  }
  sheet.getRange(1, 1, values.length, values[0].length).setValues(values)
  return updated
}

function nextProtocol() {
  var list = readSheet(SHEETS.projetos)
  var year = new Date().getFullYear().toString()
  var seq = 1
  for (var i = 0; i < list.length; i++) {
    var pRaw = list[i].protocolo
    if (!pRaw) continue
    var p = String(pRaw)
    if (p.indexOf(year) === 0) {
      var tail = p.substring(year.length)
      var n = parseInt(tail, 10)
      if (!isNaN(n) && n >= seq) seq = n + 1
    }
  }
  var padded = ('000000' + seq).slice(-6)
  return year + padded
}

function isSameMonth(dateStr) {
  try {
    var d = new Date(dateStr)
    var now = new Date()
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  } catch (e) { return false }
}

function doGet(e) {
  var route = (e && e.parameter && e.parameter.route) || ''
  // Sem route: servir a UI (HTML Service)
  if (!route) {
    return HtmlService.createHtmlOutputFromFile('index').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
  }
  if (route === 'projetos') {
    var all = readSheet(SHEETS.projetos)
    var periodo = e.parameter && e.parameter.periodo
    var query = e.parameter && e.parameter.query
    var filtered = all
    if (periodo === 'mes_atual') filtered = all.filter(function (p) { return isSameMonth(p['criado em']) })
    if (query && query.trim()) {
      var q = query.trim().toLowerCase()
      filtered = filtered.filter(function (p) {
        return String(p.cliente_nome || '').toLowerCase().indexOf(q) >= 0 || String(p.protocolo || '') === query
      })
    }
    return json(filtered)
  }
  if (route === 'projeto') {
    var id = (e.parameter && e.parameter.id) || ''
    var proj = readSheet(SHEETS.projetos).find(function (p) { return String(p.id) === String(id) })
    return json(proj || {})
  }
  if (route === 'tipos-projeto') {
    return json(readSheet(SHEETS.tiposProjeto))
  }
  if (route === 'assessorias') {
    return json(readSheet(SHEETS.assessorias))
  }
  if (route === 'usuarios') {
    return json(readSheet(SHEETS.usuarios))
  }
  if (route === 'checklist') {
    var projetoId = (e.parameter && e.parameter.projetoId) || ''
    var list = readSheet(SHEETS.checklists).filter(function (i) { return String(i.projeto_id) === String(projetoId) })
    return json(list)
  }
  if (route === 'checklist-templates') {
    // Lista modelos de checklist (documentos obrigatórios) por tipo de projeto
    var tipoId = (e.parameter && e.parameter.tipo_projeto_id) || ''
    var allTpl = readSheet(SHEETS.checklistTemplates)
    var filteredTpl = tipoId ? allTpl.filter(function (t) { return String(t.tipo_projeto_id) === String(tipoId) }) : allTpl
    return json(filteredTpl)
  }
  if (route === 'comentarios') {
    ensureHeaders(SHEETS.comentarios, EXPECTED.Comentarios)
    var projetoId3 = (e.parameter && (e.parameter.projetoId || e.parameter.projeto_id)) || ''
    var allC = readSheet(SHEETS.comentarios)
    var filteredC = projetoId3 ? allC.filter(function (c) { return String(c.projeto_id) === String(projetoId3) }) : allC
    return json(filteredC)
  }
  return json({ ok: true })
}

// Funções gs_* no escopo global (para google.script.run)
function gs_bootstrap() {
  ensureHeaders(SHEETS.projetos, EXPECTED.Projetos)
  pruneLegacyDateColumnsForProjetos()
  ensureHeaders(SHEETS.tiposProjeto, EXPECTED.TiposProjeto)
  ensureHeaders(SHEETS.checklistTemplates, EXPECTED.ChecklistTemplates)
  ensureHeaders(SHEETS.checklists, EXPECTED.Checklists)
  ensureHeaders(SHEETS.assessorias, EXPECTED.Assessorias)
  ensureHeaders(SHEETS.usuarios, EXPECTED.Usuarios)
  ensureHeaders(SHEETS.historico, EXPECTED.HistoricoStatus)
  ensureHeaders(SHEETS.comentarios, EXPECTED.Comentarios)
  // Cria usuário padrão admin, se não existir
  try { ensureDefaultAdminUser() } catch (e) {}
  return { ok: true }
}

function gs_listTiposProjeto() {
  return readSheet(SHEETS.tiposProjeto)
}

function gs_createTipoProjeto(payload) {
  // Garante cabeçalhos antes de escrever
  ensureHeaders(SHEETS.tiposProjeto, EXPECTED.TiposProjeto)

  var now = new Date().toISOString()
  var tp = {
    id: Utilities.getUuid(),
    nome: payload && payload.nome || '',
    descricao: payload && payload.descricao || '',
    'criado em': now,
    'atualizado em': now,
  }
  writeRow(SHEETS.tiposProjeto, tp)
  return tp
}

function gs_listComentarios(projetoId) {
  ensureHeaders(SHEETS.comentarios, EXPECTED.Comentarios)
  var all = readSheet(SHEETS.comentarios)
  if (!projetoId) return all
  return all.filter(function (c) { return String(c.projeto_id) === String(projetoId) })
}

function gs_createComentario(payload) {
  ensureHeaders(SHEETS.comentarios, EXPECTED.Comentarios)
  var nowC = new Date().toISOString()
  var cmt = {
    id: Utilities.getUuid(),
    projeto_id: payload && (payload.projeto_id || payload.projetoId) || '',
    usuario_id: payload && (payload.usuario_id || payload.usuarioId) || '',
    usuario_nome: payload && (payload.usuario_nome || payload.usuarioNome) || '',
    texto: payload && payload.texto || '',
    'criado em': nowC,
    'atualizado em': nowC,
  }
  writeRow(SHEETS.comentarios, cmt)
  return cmt
}

function gs_listAssessorias() {
  return readSheet(SHEETS.assessorias)
}

function gs_createAssessoria(payload) {
  // Garante cabeçalhos antes de escrever
  ensureHeaders(SHEETS.assessorias, EXPECTED.Assessorias)

  var now = new Date().toISOString()
  var as = {
    id: Utilities.getUuid(),
    nome: payload && payload.nome || '',
    responsavel: payload && payload.responsavel || '',
    whatsapp: payload && payload.whatsapp || '',
    email: payload && payload.email || '',
    'criado em': now,
    'atualizado em': now,
  }
  writeRow(SHEETS.assessorias, as)
  return as
}

// Usuários (HTML Service)
function gs_listUsuarios() {
  ensureHeaders(SHEETS.usuarios, EXPECTED.Usuarios)
  return readSheet(SHEETS.usuarios)
}

function gs_createUsuario(payload) {
  ensureHeaders(SHEETS.usuarios, EXPECTED.Usuarios)
  var now = new Date().toISOString()
  var obj = {
    id: Utilities.getUuid(),
    email: payload && payload.email || '',
    username: payload && payload.username || '',
    password: payload && payload.password || '',
    nome: payload && payload.nome || (payload && payload.username || ''),
    'criado em': now,
    'atualizado em': now,
  }
  writeRow(SHEETS.usuarios, obj)
  return { id: obj.id, email: obj.email, nome: obj.nome }
}

function gs_authLogin(identifier, password) {
  ensureHeaders(SHEETS.usuarios, EXPECTED.Usuarios)
  var all = readSheet(SHEETS.usuarios)
  var found = null
  for (var i = 0; i < all.length; i++) {
    var u = all[i]
    var ok = (identifier && identifier.email && String(u.email) === String(identifier.email)) ||
             (identifier && identifier.username && String(u.username) === String(identifier.username))
    if (ok && String(u.password) === String(password)) { found = u; break }
  }
  if (!found) return { ok: false, error: 'Credenciais inválidas' }
  return { ok: true, user: { id: found.id, email: found.email, nome: found.nome } }
}
// Listagem e cadastro de documentos obrigatórios (ChecklistTemplates)
function gs_listChecklistTemplates(tipoId) {
  var all = readSheet(SHEETS.checklistTemplates)
  if (!tipoId) return all
  return all.filter(function (t) { return String(t.tipo_projeto_id) === String(tipoId) })
}

function gs_createChecklistTemplate(payload) {
  ensureHeaders(SHEETS.checklistTemplates, EXPECTED.ChecklistTemplates)
  var now = new Date().toISOString()
  var tpl = {
    id: Utilities.getUuid(),
    tipo_projeto_id: payload && payload.tipo_projeto_id || '',
    documento_nome: payload && payload.documento_nome || '',
    descricao: payload && payload.descricao || '',
    'criado em': now,
    'atualizado em': now,
  }
  writeRow(SHEETS.checklistTemplates, tpl)
  return tpl
}

function gs_bulkCreateChecklistTemplates(tipoId, docs) {
  ensureHeaders(SHEETS.checklistTemplates, EXPECTED.ChecklistTemplates)
  var created = []
  var now = new Date().toISOString()
  if (docs && docs.length) {
    for (var i = 0; i < docs.length; i++) {
      var d = docs[i]
      var tpl = {
        id: Utilities.getUuid(),
        tipo_projeto_id: tipoId || (d && d.tipo_projeto_id) || '',
        documento_nome: d && d.documento_nome || '',
        descricao: d && d.descricao || '',
        'criado em': now,
        'atualizado em': now,
      }
      writeRow(SHEETS.checklistTemplates, tpl)
      created.push(tpl)
    }
  }
  return created
}

// Criação de projeto (HTML Service) seguindo o mesmo padrão do gs_createTipoProjeto
function gs_createProjeto(payload) {
  ensureHeaders(SHEETS.projetos, EXPECTED.Projetos)
  var now = new Date().toISOString()
  var obj = {
    id: Utilities.getUuid(),
    protocolo: nextProtocol(),
    cliente_nome: payload && payload.cliente_nome || '',
    cliente_whatsapp: payload && payload.cliente_whatsapp || '',
    telefone: payload && payload.telefone || '',
    valor_solicitado: payload && payload.valor_solicitado || '',
    programa: payload && payload.programa || '',
    tipo_projeto_id: payload && payload.tipo_projeto_id || '',
    assessoria_id: payload && payload.assessoria_id || '',
    etapa_kanban: 'Entrada',
    status: 'ativo',
    'criado em': now,
    'atualizado em': now,
  }
  writeRow(SHEETS.projetos, obj)
  // Gera checklist automaticamente com base no tipo do projeto
  try { gs_gerarChecklist(obj.id) } catch (e) {}
  return obj
}

function gs_getProjeto(id) {
  var proj = readSheet(SHEETS.projetos).find(function (p) { return String(p.id) === String(id) })
  return proj || {}
}

// Operações de checklist para HTML Service
function gs_gerarChecklist(projetoId) {
  ensureHeaders(SHEETS.checklistTemplates, EXPECTED.ChecklistTemplates)
  ensureHeaders(SHEETS.checklists, EXPECTED.Checklists)
  var projeto = readSheet(SHEETS.projetos).find(function (p) { return String(p.id) === String(projetoId) })
  if (!projeto) return { ok: false }
  var tipoId = projeto.tipo_projeto_id
  var templates = readSheet(SHEETS.checklistTemplates).filter(function (t) { return String(t.tipo_projeto_id) === String(tipoId) })
  var existentes = readSheet(SHEETS.checklists).filter(function (i) { return String(i.projeto_id) === String(projetoId) }).map(function (i) { return i.documento_nome })
  for (var i = 0; i < templates.length; i++) {
    var t = templates[i]
    // Evita duplicidade
    if (existentes.indexOf(t.documento_nome) >= 0) continue
    var nowGen = new Date().toISOString()
    writeRow(SHEETS.checklists, {
      id: Utilities.getUuid(),
      projeto_id: projetoId,
      documento_nome: t.documento_nome,
      status: 'pendente',
      observacao: '',
      data_atualizacao: nowGen,
      'criado em': nowGen,
      'atualizado em': nowGen,
    })
  }
  return { ok: true }
}

function gs_getChecklist(projetoId) {
  return readSheet(SHEETS.checklists).filter(function (i) { return String(i.projeto_id) === String(projetoId) })
}

// Criação de item individual do checklist (HTML Service)
function gs_createChecklistItem(payload) {
  ensureHeaders(SHEETS.checklists, EXPECTED.Checklists)
  var projetoId = payload && (payload.projetoId || payload.projeto_id) || ''
  var documentoNome = payload && payload.documento_nome || ''
  var observacao = payload && payload.observacao || ''
  if (!projetoId || !documentoNome) {
    throw new Error('Dados inválidos: é necessário projetoId e documento_nome')
  }
  var now = new Date().toISOString()
  var obj = {
    id: Utilities.getUuid(),
    projeto_id: projetoId,
    documento_nome: documentoNome,
    status: 'pendente',
    observacao: observacao,
    data_atualizacao: now,
    'criado em': now,
    'atualizado em': now,
  }
  writeRow(SHEETS.checklists, obj)
  return obj
}

function gs_updateChecklistItem(projetoId, itemId, partial) {
  ensureHeaders(SHEETS.checklists, EXPECTED.Checklists)
  var updated2 = updateRows(SHEETS.checklists, function (i) {
    return String(i.id) === String(itemId) && String(i.projeto_id) === String(projetoId)
  }, function (i) {
    if (partial.status) i.status = partial.status
    if (partial.observacao !== undefined) i.observacao = partial.observacao
    var nowUpd = new Date().toISOString()
    i.data_atualizacao = nowUpd
    i['atualizado em'] = nowUpd
    return i
  })
  return updated2.length ? updated2[0] : {}
}

// Atualização em lote de itens do checklist (HTML Service)
function gs_bulkUpdateChecklist(projetoId, items) {
  ensureHeaders(SHEETS.checklists, EXPECTED.Checklists)
  if (!items || !items.length) return []
  var nowUpd = new Date().toISOString()
  var updatedAll = []
  for (var k = 0; k < items.length; k++) {
    (function (it) {
      var updated = updateRows(SHEETS.checklists, function (i) {
        return String(i.id) === String(it.id) && String(i.projeto_id) === String(projetoId)
      }, function (i) {
        if (it.status) i.status = it.status
        if (it.observacao !== undefined) i.observacao = it.observacao
        i.data_atualizacao = nowUpd
        i['atualizado em'] = nowUpd
        return i
      })
      if (updated && updated.length) updatedAll.push(updated[0])
    })(items[k])
  }
  return updatedAll
}

function gs_moverProjetoEtapa(id, para) {
  ensureHeaders(SHEETS.projetos, EXPECTED.Projetos)
  var now2 = new Date().toISOString()
  var updated = updateRows(SHEETS.projetos, function (p) { return String(p.id) === String(id) }, function (p) {
    p.etapa_kanban = para
    p['atualizado em'] = now2
    return p
  })
  return updated.length ? updated[0] : {}
}

function gs_searchProjetos(query) {
  var all = readSheet(SHEETS.projetos)
  var filtered = all
  if (query && String(query).trim()) {
    var q = String(query).trim().toLowerCase()
    filtered = all.filter(function (p) {
      return String(p.cliente_nome || '').toLowerCase().indexOf(q) >= 0 || String(p.protocolo || '') === query
    })
  }
  return filtered
}

function gs_listProjetosMesAtual() {
  var all = readSheet(SHEETS.projetos)
  return all.filter(function (p) { return isSameMonth(p['criado em']) })
}

function doPost(e) {
  var payload = {}
  try {
    payload = e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {}
  } catch (err) {
    payload = {}
  }
  var route = payload.route || (e.parameter && e.parameter.route) || ''

  if (route === 'bootstrap') {
    ensureHeaders(SHEETS.projetos, EXPECTED.Projetos)
    pruneLegacyDateColumnsForProjetos()
    ensureHeaders(SHEETS.tiposProjeto, EXPECTED.TiposProjeto)
    ensureHeaders(SHEETS.checklistTemplates, EXPECTED.ChecklistTemplates)
    ensureHeaders(SHEETS.checklists, EXPECTED.Checklists)
    ensureHeaders(SHEETS.assessorias, EXPECTED.Assessorias)
    ensureHeaders(SHEETS.usuarios, EXPECTED.Usuarios)
    ensureHeaders(SHEETS.historico, EXPECTED.HistoricoStatus)
    ensureHeaders(SHEETS.comentarios, EXPECTED.Comentarios)
    // Cria usuário padrão admin, se não existir
    try { ensureDefaultAdminUser() } catch (e) {}
    return json({ ok: true })
  }

  if (route === 'projetos') {
    // Garante cabeçalhos antes de escrever
    ensureHeaders(SHEETS.projetos, EXPECTED.Projetos)

    var id = Utilities.getUuid()
    var protocolo = nextProtocol()
    var now = new Date().toISOString()
    var obj = {
      id: id,
      protocolo: protocolo,
      cliente_nome: payload.cliente_nome || '',
      cliente_whatsapp: payload.cliente_whatsapp || '',
      telefone: payload.telefone || '',
      valor_solicitado: payload.valor_solicitado || '',
      programa: payload.programa || '',
      tipo_projeto_id: payload.tipo_projeto_id || '',
      assessoria_id: payload.assessoria_id || '',
      etapa_kanban: 'Entrada',
      status: 'ativo',
      'criado em': now,
      'atualizado em': now,
    }
    writeRow(SHEETS.projetos, obj)
    // Gera checklist automaticamente após criação
    try { gs_gerarChecklist(obj.id) } catch (e) {}
    return json(obj)
  }

  if (route === 'projetos/create') {
    // Mesmo padrão do cadastro de tipos: rota explícita '/create'
    ensureHeaders(SHEETS.projetos, EXPECTED.Projetos)

    var nowCreate = new Date().toISOString()
    var objCreate = {
      id: Utilities.getUuid(),
      protocolo: nextProtocol(),
      cliente_nome: payload.cliente_nome || '',
      cliente_whatsapp: payload.cliente_whatsapp || '',
      telefone: payload.telefone || '',
      valor_solicitado: payload.valor_solicitado || '',
      programa: payload.programa || '',
      tipo_projeto_id: payload.tipo_projeto_id || '',
      assessoria_id: payload.assessoria_id || '',
      etapa_kanban: 'Entrada',
      status: 'ativo',
      'criado em': nowCreate,
      'atualizado em': nowCreate,
    }
    writeRow(SHEETS.projetos, objCreate)
    // Gera checklist automaticamente após criação
    try { gs_gerarChecklist(objCreate.id) } catch (e) {}
    return json(objCreate)
  }

  if (route === 'projetos/mover') {
    // Garante cabeçalhos antes de atualizar
    ensureHeaders(SHEETS.projetos, EXPECTED.Projetos)

    var pid = payload.id
    var etapa = payload.etapa_kanban
    var now2 = new Date().toISOString()
    var updated = updateRows(SHEETS.projetos, function (p) { return String(p.id) === String(pid) }, function (p) {
      p.etapa_kanban = etapa
      p['atualizado em'] = now2
      return p
    })
    return json(updated.length ? updated[0] : {})
  }

  if (route === 'checklist/generate') {
    // Garante cabeçalhos nas abas usadas
    ensureHeaders(SHEETS.checklistTemplates, EXPECTED.ChecklistTemplates)
    ensureHeaders(SHEETS.checklists, EXPECTED.Checklists)

    var projetoId = payload.projetoId
    var projeto = readSheet(SHEETS.projetos).find(function (p) { return String(p.id) === String(projetoId) })
    if (!projeto) return json({ ok: false, error: 'Projeto não encontrado' })
    var tipoId = projeto.tipo_projeto_id
    var templates = readSheet(SHEETS.checklistTemplates).filter(function (t) { return String(t.tipo_projeto_id) === String(tipoId) })
    var existentes = readSheet(SHEETS.checklists).filter(function (i) { return String(i.projeto_id) === String(projetoId) }).map(function (i) { return i.documento_nome })
    for (var i = 0; i < templates.length; i++) {
      var t = templates[i]
      // Evita duplicidade
      if (existentes.indexOf(t.documento_nome) >= 0) continue
      var nowGen = new Date().toISOString()
      writeRow(SHEETS.checklists, {
        id: Utilities.getUuid(),
        projeto_id: projetoId,
        documento_nome: t.documento_nome,
        status: 'pendente',
        observacao: '',
        data_atualizacao: nowGen,
        'criado em': nowGen,
        'atualizado em': nowGen,
      })
    }
    return json({ ok: true })
  }

  if (route === 'checklist/update') {
    // Garante cabeçalhos antes de atualizar
    ensureHeaders(SHEETS.checklists, EXPECTED.Checklists)

    var projetoId2 = payload.projetoId
    var itemId = payload.id
    var partial = payload
    var updated2 = updateRows(SHEETS.checklists, function (i) {
      return String(i.id) === String(itemId) && String(i.projeto_id) === String(projetoId2)
    }, function (i) {
      if (partial.status) i.status = partial.status
      if (partial.observacao !== undefined) i.observacao = partial.observacao
      var nowUpd = new Date().toISOString()
      i.data_atualizacao = nowUpd
      i['atualizado em'] = nowUpd
      return i
    })
    return json(updated2.length ? updated2[0] : {})
  }

  if (route === 'checklist/bulk-update') {
    // Atualiza múltiplos itens de uma vez
    ensureHeaders(SHEETS.checklists, EXPECTED.Checklists)
    var projetoIdBulk = payload.projetoId
    var itemsBulk = payload.items || []
    var nowUpdBulk = new Date().toISOString()
    var updatedAllBulk = []
    for (var j = 0; j < itemsBulk.length; j++) {
      var itB = itemsBulk[j]
      var updatedB = updateRows(SHEETS.checklists, function (i) {
        return String(i.id) === String(itB.id) && String(i.projeto_id) === String(projetoIdBulk)
      }, function (i) {
        if (itB.status) i.status = itB.status
        if (itB.observacao !== undefined) i.observacao = itB.observacao
        i.data_atualizacao = nowUpdBulk
        i['atualizado em'] = nowUpdBulk
        return i
      })
      if (updatedB && updatedB.length) updatedAllBulk.push(updatedB[0])
    }
    return json(updatedAllBulk)
  }

  if (route === 'checklist/create') {
    // Cria um item individual no checklist
    ensureHeaders(SHEETS.checklists, EXPECTED.Checklists)
    var projetoIdCreate = payload.projeto_id || payload.projetoId || ''
    var docNomeCreate = payload.documento_nome || ''
    var observacaoCreate = payload.observacao || ''
    if (!projetoIdCreate || !docNomeCreate) {
      return json({ ok: false, error: 'Dados inválidos: é necessário projeto_id e documento_nome' })
    }
    var nowCreateItem = new Date().toISOString()
    var objItem = {
      id: Utilities.getUuid(),
      projeto_id: projetoIdCreate,
      documento_nome: docNomeCreate,
      status: 'pendente',
      observacao: observacaoCreate,
      data_atualizacao: nowCreateItem,
      'criado em': nowCreateItem,
      'atualizado em': nowCreateItem,
    }
    writeRow(SHEETS.checklists, objItem)
    return json(objItem)
  }

  if (route === 'tipos-projeto/create') {
    // Garante cabeçalhos antes de escrever
    ensureHeaders(SHEETS.tiposProjeto, EXPECTED.TiposProjeto)

    var nowTp = new Date().toISOString()
    var tp = {
      id: Utilities.getUuid(),
      nome: payload.nome || '',
      descricao: payload.descricao || '',
      'criado em': nowTp,
      'atualizado em': nowTp,
    }
    writeRow(SHEETS.tiposProjeto, tp)
    // Suporte opcional para criação de documentos obrigatórios juntos
    if (payload && payload.documentos && payload.documentos.length) {
      ensureHeaders(SHEETS.checklistTemplates, EXPECTED.ChecklistTemplates)
      for (var i = 0; i < payload.documentos.length; i++) {
        var d = payload.documentos[i]
        var nowDoc = new Date().toISOString()
        writeRow(SHEETS.checklistTemplates, {
          id: Utilities.getUuid(),
          tipo_projeto_id: tp.id,
          documento_nome: d && d.documento_nome || '',
          descricao: d && d.descricao || '',
          'criado em': nowDoc,
          'atualizado em': nowDoc,
        })
      }
    }
    return json(tp)
  }

  if (route === 'assessorias/create') {
    // Garante cabeçalhos antes de escrever
    ensureHeaders(SHEETS.assessorias, EXPECTED.Assessorias)

    var nowAs = new Date().toISOString()
    var as = {
      id: Utilities.getUuid(),
      nome: payload.nome || '',
      responsavel: payload.responsavel || '',
      whatsapp: payload.whatsapp || '',
      email: payload.email || '',
      'criado em': nowAs,
      'atualizado em': nowAs,
    }
    writeRow(SHEETS.assessorias, as)
    return json(as)
  }

  if (route === 'usuarios/create') {
    // Garante cabeçalhos antes de escrever
    ensureHeaders(SHEETS.usuarios, EXPECTED.Usuarios)

    var nowU = new Date().toISOString()
    var user = {
      id: Utilities.getUuid(),
      email: payload.email || '',
      username: payload.username || '',
      password: payload.password || '',
      nome: payload.nome || (payload.username || ''),
      'criado em': nowU,
      'atualizado em': nowU,
    }
    writeRow(SHEETS.usuarios, user)
    return json({ id: user.id, email: user.email, nome: user.nome })
  }

  if (route === 'auth/login') {
    ensureHeaders(SHEETS.usuarios, EXPECTED.Usuarios)
    var allU = readSheet(SHEETS.usuarios)
    var identEmail = payload.email || ''
    var identUsername = payload.username || ''
    var pwd = payload.password || ''
    var found = null
    for (var iU = 0; iU < allU.length; iU++) {
      var u = allU[iU]
      var idOk = (identEmail && String(u.email) === String(identEmail)) || (identUsername && String(u.username) === String(identUsername))
      if (idOk && String(u.password) === String(pwd)) { found = u; break }
    }
    if (!found) return json({ ok: false, error: 'Credenciais inválidas' })
    return json({ ok: true, user: { id: found.id, email: found.email, nome: found.nome } })
  }

  if (route === 'checklist-templates/create') {
    ensureHeaders(SHEETS.checklistTemplates, EXPECTED.ChecklistTemplates)
    var nowCt = new Date().toISOString()
    var ct = {
      id: Utilities.getUuid(),
      tipo_projeto_id: payload.tipo_projeto_id || '',
      documento_nome: payload.documento_nome || '',
      descricao: payload.descricao || '',
      'criado em': nowCt,
      'atualizado em': nowCt,
    }
    writeRow(SHEETS.checklistTemplates, ct)
    return json(ct)
  }

  // Comentários: criar e listar via HTTP
  if (route === 'comentarios/create') {
    ensureHeaders(SHEETS.comentarios, EXPECTED.Comentarios)
    var nowC = new Date().toISOString()
    var cmt = {
      id: Utilities.getUuid(),
      projeto_id: payload.projeto_id || payload.projetoId || '',
      usuario_id: payload.usuario_id || payload.usuarioId || '',
      usuario_nome: payload.usuario_nome || payload.usuarioNome || '',
      texto: payload.texto || '',
      'criado em': nowC,
      'atualizado em': nowC,
    }
    writeRow(SHEETS.comentarios, cmt)
    return json(cmt)
  }

  if (route === 'checklist-templates/bulk-create') {
    ensureHeaders(SHEETS.checklistTemplates, EXPECTED.ChecklistTemplates)
    var tipoIdBulk = payload.tipo_projeto_id || ''
    var docsBulk = payload.documentos || []
    var createdBulk = []
    var nowB = new Date().toISOString()
    for (var iB = 0; iB < docsBulk.length; iB++) {
      var dB = docsBulk[iB]
      var ctB = {
        id: Utilities.getUuid(),
        tipo_projeto_id: tipoIdBulk,
        documento_nome: dB && dB.documento_nome || '',
        descricao: dB && dB.descricao || '',
        'criado em': nowB,
        'atualizado em': nowB,
      }
      writeRow(SHEETS.checklistTemplates, ctB)
      createdBulk.push(ctB)
    }
    return json(createdBulk)
  }

  return json({ ok: false, error: 'Rota inválida' })
}