export const PLATE_RE = /^[A-Z]{3}\s?\d{3}[A-Z]$/
export const normPlate = (p) => p.toUpperCase().replace(/\s+/g, ' ').trim()
export const validPlate = (p) => PLATE_RE.test(normPlate(p))
export const validPhone = (p) => !p || /^(\+250|0)?7\d{8}$/.test(p.replace(/\s/g, ''))
export const fmtTime = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
export const toCSV = (rows) => rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
export const downloadCSV = (name, rows) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([toCSV(rows)], { type: 'text/csv' }))
  a.download = name; a.click(); URL.revokeObjectURL(a.href)
}
export const duration = (a, b) => { const m = Math.max(1, Math.round((new Date(b) - new Date(a)) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min` }
