// Classe/objeto: api
import axios from 'axios'
import type { Projeto, ChecklistItem, TipoProjeto, Assessoria, ChecklistTemplate, AuthUser, Comentario, Usuario } from '../types'

function isAppsScriptHtml(): boolean {
  return typeof window !== 'undefined' &&
    !!(window as any).google &&
    !!(window as any).google.script &&
    String(window.location.host).includes('script.googleusercontent.com')
}

function gsRun<T>(method: string, ...args: any[]): Promise<T> {
  return new Promise((resolve, reject) => {
    // @ts-ignore
    (window as any).google.script.run
      .withSuccessHandler((res: T) => resolve(res))
      .withFailureHandler((err: any) => reject(err))[method](...args)
  })
}

const baseURL = import.meta.env.VITE_APPS_SCRIPT_BASE_URL || ''
export const http = axios.create({ baseURL })

export const api = {
  async authLogin({ email, username, password }: { email?: string; username?: string; password: string }): Promise<AuthUser | null> {
    try {
      if (isAppsScriptHtml()) {
        const res = await gsRun<{ ok: boolean; user?: AuthUser; error?: string }>('gs_authLogin', { email: email || '', username: username || '' }, password)
        return res && res.ok && res.user ? res.user : null
      }
      const { data } = await http.post('', { route: 'auth/login', email, username, password })
      return data && data.ok && data.user ? (data.user as AuthUser) : null
    } catch (e) {
      console.error('authLogin error', e)
      return null
    }
  },
  async createUsuario(payload: { email: string; username: string; password: string; nome?: string }): Promise<AuthUser | null> {
    try {
      if (isAppsScriptHtml()) {
        const res = await gsRun<{ id: string; email: string; nome: string }>('gs_createUsuario', payload)
        return res ? { id: res.id, email: res.email, nome: res.nome } : null
      }
      const { data } = await http.post('', { route: 'usuarios/create', ...payload })
      return data ? { id: data.id, email: data.email, nome: data.nome } : null
    } catch (e) {
      console.error('createUsuario error', e)
      return null
    }
  },
  async createProjeto(payload: Partial<Projeto>): Promise<Projeto | null> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<Projeto>('gs_createProjeto', payload)
      }
      const { data } = await http.post('', { route: 'projetos/create', ...payload })
      return data
    } catch (e) {
      console.error('createProjeto error', e)
      return null
    }
  },
  async searchProjetos(query: string): Promise<Projeto[]> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<Projeto[]>('gs_searchProjetos', query)
      }
      const { data } = await http.get('', { params: { route: 'projetos', query } })
      return data
    } catch (e) {
      console.error('searchProjetos error', e)
      return []
    }
  },
  async listProjetos(): Promise<Projeto[]> {
    try {
      if (isAppsScriptHtml()) {
        // Sem filtros: reutiliza busca com query vazia
        return await gsRun<Projeto[]>('gs_searchProjetos', '')
      }
      const { data } = await http.get('', { params: { route: 'projetos' } })
      return Array.isArray(data) ? data : []
    } catch (e) {
      console.error('listProjetos error', e)
      return []
    }
  },
  async getProjeto(id: string): Promise<Projeto | null> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<Projeto>('gs_getProjeto', id)
      }
      const { data } = await http.get('', { params: { route: 'projeto', id } })
      return data || null
    } catch (e) {
      console.error('getProjeto error', e)
      return null
    }
  },
  async gerarChecklist(projetoId: string): Promise<boolean> {
    try {
      if (isAppsScriptHtml()) {
        const res = await gsRun<{ ok: boolean }>('gs_gerarChecklist', projetoId)
        return !!res.ok
      }
      await http.post('', { route: 'checklist/generate', projetoId })
      return true
    } catch (e) {
      console.error('gerarChecklist error', e)
      return false
    }
  },
  async getChecklist(projetoId: string): Promise<ChecklistItem[]> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<ChecklistItem[]>('gs_getChecklist', projetoId)
      }
      const { data } = await http.get('', { params: { route: 'checklist', projetoId } })
      return data
    } catch (e) {
      console.error('getChecklist error', e)
      return []
    }
  },
  async updateChecklistItem(projetoId: string, itemId: string, partial: Partial<ChecklistItem>): Promise<ChecklistItem> {
    if (isAppsScriptHtml()) {
      return await gsRun<ChecklistItem>('gs_updateChecklistItem', projetoId, itemId, partial)
    }
    const { data } = await http.post('', { route: 'checklist/update', projetoId, id: itemId, ...partial })
    return data
  },
  async bulkUpdateChecklistItems(
    projetoId: string,
    items: Array<{ id: string; status?: ChecklistItem['status']; observacao?: string }>
  ): Promise<ChecklistItem[]> {
    if (isAppsScriptHtml()) {
      return await gsRun<ChecklistItem[]>('gs_bulkUpdateChecklist', projetoId, items)
    }
    const { data } = await http.post('', { route: 'checklist/bulk-update', projetoId, items })
    return Array.isArray(data) ? data : []
  },
  async createChecklistItem(
    projetoId: string,
    documento_nome: string,
    observacao?: string
  ): Promise<ChecklistItem | null> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<ChecklistItem>('gs_createChecklistItem', {
          projetoId,
          documento_nome,
          observacao: observacao || ''
        })
      }
      const { data } = await http.post('', {
        route: 'checklist/create',
        projeto_id: projetoId,
        documento_nome,
        observacao: observacao || ''
      })
      return data || null
    } catch (e) {
      console.error('createChecklistItem error', e)
      return null
    }
  },
  async listProjetosMesAtual(): Promise<Projeto[]> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<Projeto[]>('gs_listProjetosMesAtual')
      }
      const { data } = await http.get('', { params: { route: 'projetos', periodo: 'mes_atual' } })
      return Array.isArray(data) ? data : []
    } catch (e) {
      console.error('listProjetosMesAtual error', e)
      return []
    }
  },
  async moverProjetoEtapa(id: string, para: string): Promise<Projeto> {
    if (isAppsScriptHtml()) {
      return await gsRun<Projeto>('gs_moverProjetoEtapa', id, para)
    }
    const { data } = await http.post('', { route: 'projetos/mover', id, etapa_kanban: para })
    return data
  },
  async listTiposProjeto(): Promise<TipoProjeto[]> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<TipoProjeto[]>('gs_listTiposProjeto')
      }
      const { data } = await http.get('', { params: { route: 'tipos-projeto' } })
      return Array.isArray(data) ? data : []
    } catch (e) {
      console.error('listTiposProjeto error', e)
      return []
    }
  },
  async createTipoProjeto(payload: Partial<TipoProjeto>): Promise<TipoProjeto> {
    if (isAppsScriptHtml()) {
      return await gsRun<TipoProjeto>('gs_createTipoProjeto', payload)
    }
    const { data } = await http.post('', { route: 'tipos-projeto/create', ...payload })
    return data
  },
  async createTipoProjetoWithDocs(payload: Partial<TipoProjeto> & { documentos?: Array<{ documento_nome: string; descricao?: string }> }): Promise<TipoProjeto> {
    if (isAppsScriptHtml()) {
      // No HTML Service, a função gs_createTipoProjeto não cria os documentos.
      // Após criar o Tipo, criamos os templates em lote usando gs_bulkCreateChecklistTemplates.
      const tp = await gsRun<TipoProjeto>('gs_createTipoProjeto', payload)
      const docs = payload.documentos || []
      if (tp && tp.id && docs.length) {
        try {
          await gsRun<ChecklistTemplate[]>('gs_bulkCreateChecklistTemplates', tp.id, docs)
        } catch (e) {
          console.error('bulkCreateChecklistTemplates error', e)
        }
      }
      return tp
    }
    const { data } = await http.post('', { route: 'tipos-projeto/create', ...payload })
    return data
  },
  async listChecklistTemplates(tipo_projeto_id?: string): Promise<ChecklistTemplate[]> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<ChecklistTemplate[]>('gs_listChecklistTemplates', tipo_projeto_id || '')
      }
      const { data } = await http.get('', { params: { route: 'checklist-templates', tipo_projeto_id } })
      return Array.isArray(data) ? data : []
    } catch (e) {
      console.error('listChecklistTemplates error', e)
      return []
    }
  },
  async createChecklistTemplate(payload: Partial<ChecklistTemplate>): Promise<ChecklistTemplate> {
    if (isAppsScriptHtml()) {
      return await gsRun<ChecklistTemplate>('gs_createChecklistTemplate', payload)
    }
    const { data } = await http.post('', { route: 'checklist-templates/create', ...payload })
    return data
  },
  async bulkCreateChecklistTemplates(tipo_projeto_id: string, documentos: Array<{ documento_nome: string; descricao?: string }>): Promise<ChecklistTemplate[]> {
    if (isAppsScriptHtml()) {
      return await gsRun<ChecklistTemplate[]>('gs_bulkCreateChecklistTemplates', tipo_projeto_id, documentos)
    }
    const { data } = await http.post('', { route: 'checklist-templates/bulk-create', tipo_projeto_id, documentos })
    return Array.isArray(data) ? data : []
  },
  async listAssessorias(): Promise<Assessoria[]> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<Assessoria[]>('gs_listAssessorias')
      }
      const { data } = await http.get('', { params: { route: 'assessorias' } })
      return Array.isArray(data) ? data : []
    } catch (e) {
      console.error('listAssessorias error', e)
      return []
    }
  },
  async createAssessoria(payload: Partial<Assessoria>): Promise<Assessoria> {
    if (isAppsScriptHtml()) {
      return await gsRun<Assessoria>('gs_createAssessoria', payload)
    }
    const { data } = await http.post('', { route: 'assessorias/create', ...payload })
    return data
  },
  async listUsuarios(): Promise<Usuario[]> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<Usuario[]>('gs_listUsuarios')
      }
      const { data } = await http.get('', { params: { route: 'usuarios' } })
      return Array.isArray(data) ? data : []
    } catch (e) {
      console.error('listUsuarios error', e)
      return []
    }
  },
  async bootstrapSheets(): Promise<boolean> {
    try {
      if (isAppsScriptHtml()) {
        await gsRun<{ ok: boolean }>('gs_bootstrap')
        return true
      }
      await http.post('', { route: 'bootstrap' })
      return true
    } catch (e) {
      console.error('bootstrapSheets error', e)
      return false
    }
  },
  async listComentarios(projetoId: string): Promise<Comentario[]> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<Comentario[]>('gs_listComentarios', projetoId)
      }
      const { data } = await http.get('', { params: { route: 'comentarios', projetoId } })
      return Array.isArray(data) ? data : []
    } catch (e) {
      console.error('listComentarios error', e)
      return []
    }
  },
  async createComentario(projetoId: string, usuarioId: string, texto: string, usuarioNome?: string): Promise<Comentario | null> {
    try {
      if (isAppsScriptHtml()) {
        return await gsRun<Comentario>('gs_createComentario', { projetoId, usuarioId, usuarioNome, texto })
      }
      const { data } = await http.post('', { route: 'comentarios/create', projeto_id: projetoId, usuario_id: usuarioId, usuario_nome: usuarioNome, texto })
      return data || null
    } catch (e) {
      console.error('createComentario error', e)
      return null
    }
  },
}