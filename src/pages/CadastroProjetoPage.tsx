import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { buildWhatsAppLink } from '../utils/whatsapp'

export function CadastroProjetoModal({ onClose, onCreated }: { onClose: () => void; onCreated?: (p: any) => void }) {
  const [form, setForm] = useState({
    cliente_nome: '',
    cliente_whatsapp: '',
    valor_solicitado: '',
    programa: '',
    tipo_projeto_id: '',
    assessoria_id: '',
  })
  const [tipos, setTipos] = useState<Array<{ id: string; nome: string }>>([])
  const [assessorias, setAssessorias] = useState<Array<{ id: string; nome: string }>>([])
  const [loadingOps, setLoadingOps] = useState(false)
  const [saving, setSaving] = useState(false)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [protocolo, setProtocolo] = useState<string | null>(null)
  const [lastSubmission, setLastSubmission] = useState<{
    cliente_nome: string
    cliente_whatsapp: string
    programa: string
    assessoria_id: string
  } | null>(null)

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  const avancarConfirmacao = () => setStep(2)
  const voltarParaEdicao = () => setStep(1)

  useEffect(() => {
    let mounted = true
    setLoadingOps(true)
    Promise.all([api.listTiposProjeto(), api.listAssessorias()])
      .then(([tps, ass]) => {
        if (!mounted) return
        setTipos(Array.isArray(tps) ? tps.map((t: any) => ({ id: String(t.id || ''), nome: String(t.nome || '') })) : [])
        setAssessorias(Array.isArray(ass) ? ass.map((a: any) => ({ id: String(a.id || ''), nome: String(a.nome || '') })) : [])
      })
      .finally(() => mounted && setLoadingOps(false))
    return () => { mounted = false }
  }, [])

  const confirmarCadastro = async () => {
    setSaving(true)
    try {
      // Snapshot para manter dados da mensagem após resetar o formulário
      const submission = {
        cliente_nome: form.cliente_nome,
        cliente_whatsapp: form.cliente_whatsapp,
        programa: form.programa,
        assessoria_id: form.assessoria_id,
      }
      // Chamada ao Apps Script para criar projeto e gerar protocolo
      const res = await api.createProjeto({
        cliente_nome: form.cliente_nome,
        cliente_whatsapp: form.cliente_whatsapp,
        valor_solicitado: Number(form.valor_solicitado || 0),
        programa: form.programa,
        tipo_projeto_id: form.tipo_projeto_id,
        assessoria_id: form.assessoria_id,
      })
      setLastSubmission(submission)
      setProtocolo(res?.protocolo || null)
      setStep(3)
      if (onCreated) onCreated(res || null)
      // Resetar formulário após cadastro
      setForm({
        cliente_nome: '',
        cliente_whatsapp: '',
        valor_solicitado: '',
        programa: '',
        tipo_projeto_id: '',
        assessoria_id: '',
      })
    } finally {
      setSaving(false)
    }
  }

  const whatsappMsg = protocolo && lastSubmission
    ? `📩 Nova Solicitação Recebida, parceiros da ${assessorias.find((a) => a.id === lastSubmission.assessoria_id)?.nome || lastSubmission.assessoria_id}!\n` +
      `👨‍🌾 Cliente: ${lastSubmission.cliente_nome}\n` +
      `📎 Solicitação: ${lastSubmission.programa}\n` +
      `📌 Protocolo: ${protocolo}\n` +
      `🚀 A solicitação foi registrada e seguirá para pré-análise.`
    : ''

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div className="card" style={{ maxWidth: 820, width: '100%', margin: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>Cadastro de Projeto</h3>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>Fechar</button>
        </div>

        {step === 1 && (
          <div style={{ display: 'grid', gap: 12 }}>
            <input className="input" name="cliente_nome" placeholder="Cliente" value={form.cliente_nome} onChange={onChange} disabled={saving} />
            <input className="input" name="cliente_whatsapp" placeholder="WhatsApp (com DDD)" value={form.cliente_whatsapp} onChange={onChange} disabled={saving} />
            <input className="input" name="valor_solicitado" placeholder="Valor" value={form.valor_solicitado} onChange={onChange} disabled={saving} />
            <input className="input" name="programa" placeholder="Programa (ex: FNE Verde Sol)" value={form.programa} onChange={onChange} disabled={saving} />
            {loadingOps ? (
              <>
                <div className="skeleton" style={{ width: '100%', height: 36, borderRadius: 6 }} />
                <div className="skeleton" style={{ width: '100%', height: 36, borderRadius: 6 }} />
              </>
            ) : (
              <>
                <select className="input" name="tipo_projeto_id" value={form.tipo_projeto_id} onChange={onChange} disabled={saving || tipos.length === 0}>
                  <option value="">Selecione o Tipo de Projeto</option>
                  {tipos.map((t) => (
                    <option key={t.id} value={t.id}>{t.nome || t.id}</option>
                  ))}
                </select>
                <select className="input" name="assessoria_id" value={form.assessoria_id} onChange={onChange} disabled={saving || assessorias.length === 0}>
                  <option value="">Selecione a Assessoria</option>
                  {assessorias.map((a) => (
                    <option key={a.id} value={a.id}>{a.nome || a.id}</option>
                  ))}
                </select>
              </>
            )}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn" onClick={avancarConfirmacao} disabled={saving}>Avançar</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h4>Confirmar informações</h4>
            <pre style={{ background: '#F7F8F9', padding: 8, borderRadius: 6 }}>
              {JSON.stringify(form, null, 2)}
            </pre>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={voltarParaEdicao} disabled={saving}>Voltar</button>
              <button className="btn" onClick={confirmarCadastro} disabled={saving}>{saving ? 'Salvando...' : 'Confirmar e Cadastrar'}</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'grid', gap: 12 }}>
            <h4 style={{ margin: 0 }}>Mensagem para WhatsApp</h4>
            <p style={{ margin: 0 }}>Protocolo gerado: <strong>{protocolo}</strong></p>
            <div style={{ background: '#F7F8F9', borderRadius: 8, padding: 12, position: 'relative', zIndex: 1 }}>
              <textarea
                className="input"
                readOnly
                value={whatsappMsg}
                rows={10}
                style={{ width: '100%', minHeight: 220, resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.5 }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                gap: 8,
                justifyContent: 'flex-end',
                flexWrap: 'wrap',
                marginTop: 4,
                isolation: 'isolate',
                position: 'relative',
                zIndex: 0,
              }}
            >
              <button
                className="btn btn-secondary"
                style={{ padding: '8px 12px', fontSize: '0.9rem' }}
                onClick={() => navigator.clipboard.writeText(whatsappMsg)}
              >
                Copiar mensagem
              </button>
              <a
                className="btn"
                style={{ padding: '8px 12px', fontSize: '0.9rem' }}
                href={buildWhatsAppLink(lastSubmission?.cliente_whatsapp || '', whatsappMsg)}
                target="_blank"
                rel="noreferrer"
              >
                Abrir WhatsApp
              </a>
              <button
                className="btn"
                style={{ padding: '8px 12px', fontSize: '0.9rem' }}
                onClick={onClose}
              >
                Concluir
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default CadastroProjetoModal