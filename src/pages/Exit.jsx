import { useState } from 'react'
import { api } from '../api.js'
import { useParking } from '../context/ParkingContext.jsx'
import { PageHead, Badge } from '../components/Common.jsx'
import { normPlate, fmtDate, fmtTime, duration } from '../utils.js'

const money = (value) => new Intl.NumberFormat('en-RW', { style: 'currency', currency: 'RWF', maximumFractionDigits: 0 }).format(value)

export default function Exit({ go }) {
  const { checkout, quote, confirmPayment } = useParking()
  const [query, setQuery] = useState(''), [found, setFound] = useState(null), [message, setMessage] = useState('')
  const [quoteDetails, setQuoteDetails] = useState(null), [method, setMethod] = useState('CASH'), [reference, setReference] = useState('')
  const [receipt, setReceipt] = useState(null), [done, setDone] = useState(null), [busy, setBusy] = useState(false)

  const find = async (event) => {
    event.preventDefault()
    const plate = normPlate(query)
    if (!plate) {
      setMessage('Enter a plate number.')
      return
    }
    setBusy(true)
    setMessage('')
    setFound(null)
    setReceipt(null)
    setQuoteDetails(null)
    setReference('')
    try {
      const candidates = await api(`/sessions?status=Parked&q=${encodeURIComponent(plate)}`)
      const session = candidates.find((item) => item.plate === plate)
      setFound(session || null)
      if (!session) {
        setMessage('No active parking session found for that plate.')
        return
      }
      setQuoteDetails(await quote(session.id))
    } catch (error) {
      setMessage(error.message)
      setFound(null)
    } finally {
      setBusy(false)
    }
  }

  const processPayment = async () => {
    setBusy(true)
    setMessage('')
    try {
      const payment = await checkout(found.id, method, reference)
      setReceipt(payment)
      if (payment.status === 'SUCCESS') {
        setDone(found)
        setFound(null)
        setQuery('')
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  const resolveMobilePayment = async (success) => {
    setBusy(true)
    setMessage('')
    try {
      const result = await confirmPayment(receipt.paymentId, success)
      setReceipt({ ...receipt, ...result })
      if (result.status === 'SUCCESS') {
        setDone(found)
        setFound(null)
        setQuery('')
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (<>
    <PageHead title="Process vehicle exit" sub="Find the active parking session, collect payment, and release the space." />
    {done && <div className="notice">Payment successful. {done.plate} left space {done.slot}. <button className="link" onClick={() => go('parking')}>View parking map →</button></div>}
    {receipt && <div className="card ticket" role="status"><Badge tone={receipt.status === 'SUCCESS' ? 'green' : receipt.status === 'FAILED' ? 'gray' : 'orange'}>{receipt.status === 'SUCCESS' ? 'Payment confirmed' : receipt.status === 'FAILED' ? 'Payment failed' : 'Payment pending'}</Badge>
      <h2>Receipt · {receipt.ticket}</h2><dl><dt>Amount</dt><dd>{money(receipt.amount)}</dd><dt>Method</dt><dd>{receipt.method?.replace('_', ' ')}</dd><dt>Reference</dt><dd>{receipt.transactionReference || 'Awaiting confirmation'}</dd><dt>Status</dt><dd>{receipt.status}</dd></dl>
      {receipt.status === 'PENDING' && <><p className="muted">Simulated mobile-money payment. Confirm only after receiving payment confirmation.</p><button className="btn primary" disabled={busy} onClick={() => resolveMobilePayment(true)}>{busy ? 'Updating…' : 'Confirm simulated payment'}</button> <button className="btn" disabled={busy} onClick={() => resolveMobilePayment(false)}>Simulate failed payment</button></>}
      {receipt.status === 'FAILED' && <p className="muted">The session remains active and its space stays occupied. You can retry payment below.</p>}</div>}
    <div className="card"><h3>Find an active vehicle</h3>
      <form className="searchrow" onSubmit={find}><input aria-label="Plate number" placeholder="RDA 381M" value={query} onChange={(event) => setQuery(event.target.value)} /><button className="btn primary" disabled={busy}>{busy ? 'Searching…' : 'Find vehicle'}</button></form>
      {message && <p className="empty" role="alert">{message}</p>}</div>
    {found && <div className="two"><div className="card"><h2>{found.plate}</h2><Badge tone="orange">Occupied</Badge><dl><dt>Vehicle type</dt><dd>{found.type}</dd><dt>Driver or owner</dt><dd>{found.owner}</dd><dt>Parking space</dt><dd>{found.slot}</dd><dt>Entry</dt><dd>{fmtDate(found.entry)}, {fmtTime(found.entry)}</dd></dl></div>
      <div className="card"><h3>Exit summary</h3><dl><dt>Parking duration</dt><dd>{duration(found.entry, new Date())}</dd><dt>Exit time</dt><dd>{fmtTime(new Date())}</dd>{quoteDetails && <><dt>Amount due</dt><dd>{money(quoteDetails.amount)}</dd></>}</dl>
        <label className="field"><span>Payment method</span><select value={method} onChange={(event) => setMethod(event.target.value)}><option value="CASH">Cash</option><option value="MOBILE_MONEY">Mobile Money (simulated)</option></select></label>
        {method === 'MOBILE_MONEY' && <label className="field"><span>Transaction reference (optional)</span><input value={reference} onChange={(event) => setReference(event.target.value)} maxLength={100} /></label>}
        <p className="muted">The space is released only after successful payment.</p>
        <button className="btn primary wide" disabled={busy || !quoteDetails} onClick={processPayment}>{busy ? 'Processing…' : 'Record payment and complete exit'}</button><button className="btn wide" onClick={() => setFound(null)}>Cancel</button></div></div>}
  </>)
}
