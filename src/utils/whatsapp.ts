export function buildWhatsAppLink(phone: string | undefined | null, message: string) {
  const raw = typeof phone === 'string' ? phone : ''
  const number = raw.replace(/\D/g, '')
  const text = encodeURIComponent(message)
  const base = number ? `https://wa.me/${number}` : `https://wa.me/`
  return `${base}?text=${text}`
}