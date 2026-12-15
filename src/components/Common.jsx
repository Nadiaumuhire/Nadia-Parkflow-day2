export const Stat = ({ label, value, sub, tone = 'blue' }) => <div className="card stat"><span>{label}</span><b>{value}</b><small>{sub}</small><i className={tone} /></div>
export const Badge = ({ tone, children }) => <span className={`badge ${tone}`}>{children}</span>
export const Field = ({ label, error, children }) => <label className="field"><span>{label}</span>{children}{error && <em role="alert">{error}</em>}</label>
export const PageHead = ({ title, sub, action }) => <div className="pagehead"><div><h1>{title}</h1><p>{sub}</p></div>{action}</div>
