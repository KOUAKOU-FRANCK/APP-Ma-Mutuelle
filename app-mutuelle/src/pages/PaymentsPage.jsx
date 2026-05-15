import { useState } from 'react'
import AppLayout from '../components/AppLayout.jsx'
import { useAppData } from '../context/useAppData.js'
import { formatMoney } from '../lib/formatters.js'

function PaymentsPage() {
  const {
    memberProfile,
    paymentTypes,
    pendingPayments,
    recentPayments,
    submitPayment,
  } = useAppData()
  const [form, setForm] = useState({
    period: 'Mai 2026',
    amount: '5000',
    method: 'Mobile Money',
    reference: '',
    proofUrl: '',
    proofFile: null,
  })
  const [fileName, setFileName] = useState('')
  const [submitError, setSubmitError] = useState('')

  const handleChange = (event) => {
    const { name, value, files } = event.target
    if (name === 'proofFile') {
      const file = files?.[0] || null
      setForm((current) => ({ ...current, proofFile: file }))
      setFileName(file ? file.name : '')
      return
    }

    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')

    try {
      await submitPayment(form)
      setForm({
        period: 'Mai 2026',
        amount: '5000',
        method: 'Mobile Money',
        reference: '',
        proofUrl: '',
        proofFile: null,
      })
      setFileName('')
    } catch (error) {
      setSubmitError(error.message)
    }
  }

  return (
    <AppLayout
      title="Cotisations"
      subtitle="Suivi des versements et déclaration de preuve"
    >
      <section className="hero-card">
        <div className="hero-copy">
          <p>Situation actuelle</p>
          <h2>{memberProfile.contributionStatus}</h2>
          <p>Montant mensuel : {formatMoney(memberProfile.monthlyContribution)}</p>
        </div>
        <div className="hero-metrics">
          <strong>{memberProfile.outstandingBalance}</strong>
          <p>Solde restant</p>
          <p>Échéance : {memberProfile.nextDueDate}</p>
        </div>
      </section>

      <section className="stat-grid" aria-label="Repères de cotisation">
        {paymentTypes.map((item) => (
          <article className="stat-card" key={item.label}>
            <p>{item.label}</p>
            <strong>{formatMoney(item.amount)}</strong>
            <span>{item.description}</span>
          </article>
        ))}
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Déclarer un versement</p>
            <h2>Soumettre une preuve de paiement</h2>
          </div>
        </div>
        {submitError ? <p className="form-error">{submitError}</p> : null}
        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Période
            <input name="period" value={form.period} onChange={handleChange} />
          </label>
          <label>
            Montant
            <input
              name="amount"
              type="number"
              min="0"
              step="500"
              value={form.amount}
              onChange={handleChange}
            />
          </label>
          <label>
            Mode de paiement
            <select name="method" value={form.method} onChange={handleChange}>
              <option>Mobile Money</option>
              <option>Virement</option>
              <option>Espèces</option>
              <option>Carte bancaire</option>
            </select>
          </label>
          <label>
            Référence
            <input
              name="reference"
              placeholder="Ex: OM-123456"
              value={form.reference}
              onChange={handleChange}
            />
          </label>
          <label className="full-width">
            Lien de preuve
            <input
              name="proofUrl"
              placeholder="https://..."
              value={form.proofUrl}
              onChange={handleChange}
            />
          </label>
          <label className="full-width">
            Pièce jointe
            <input name="proofFile" type="file" accept=".jpg,.jpeg,.png,.pdf,.webp" onChange={handleChange} />
          </label>
          {fileName ? <p className="muted full-width">Fichier sélectionné: {fileName}</p> : null}
          <button className="primary-button" type="submit">
            Déclarer le paiement
          </button>
        </form>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Historique récent</p>
            <h2>Transactions enregistrées</h2>
          </div>
          <span className="tag">{recentPayments.length} opérations</span>
        </div>
        <div className="timeline-list">
          {recentPayments.map((payment) => (
            <article key={payment.id}>
              <strong>{formatMoney(payment.amount)}</strong>
              <p>{payment.month}</p>
              <span>
                {payment.method} - {payment.status}
              </span>
            </article>
          ))}
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>En attente de validation</p>
            <h2>Demandes soumises au bureau</h2>
          </div>
          <span className="tag">{pendingPayments.length}</span>
        </div>
        <div className="timeline-list">
          {pendingPayments.map((payment) => (
            <article key={payment.id}>
              <strong>{payment.memberName}</strong>
              <p>
                {payment.period} - {formatMoney(payment.amount)}
              </p>
              <span>
                {payment.method} - {payment.status}
              </span>
            </article>
          ))}
        </div>
      </section>
    </AppLayout>
  )
}

export default PaymentsPage
