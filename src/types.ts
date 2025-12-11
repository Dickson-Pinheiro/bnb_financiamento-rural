export interface Projeto {
  id: string
  protocolo: string
  cliente_nome: string
  cliente_whatsapp?: string
  telefone?: string
  valor_solicitado?: number
  programa?: string
  tipo_projeto_id?: string
  assessoria_id?: string
  etapa_kanban?: string
  status?: string
  data_criacao?: string
  data_ultima_atualizacao?: string
}

export interface ChecklistItem {
  id: string
  projeto_id: string
  documento_nome: string
  status: 'pendente' | 'entregue' | 'inválido'
  observacao?: string
  data_atualizacao?: string
}

export interface ChecklistTemplate {
  id: string
  tipo_projeto_id: string
  documento_nome: string
  descricao?: string
}

export interface TipoProjeto {
  id: string
  nome: string
  descricao?: string
}

export interface Assessoria {
  id: string
  nome: string
  whatsapp?: string
  email?: string
  responsavel?: string
}

export interface Usuario {
  id: string
  email: string
  username?: string
  password?: string
  nome?: string
}

export interface AuthUser {
  id: string
  email: string
  nome: string
}

export interface Comentario {
  id: string
  projeto_id: string
  usuario_id: string
  usuario_nome?: string
  texto: string
  'criado em'?: string
  'atualizado em'?: string
}