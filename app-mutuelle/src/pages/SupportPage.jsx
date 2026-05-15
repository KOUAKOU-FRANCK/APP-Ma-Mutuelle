import { useState } from 'react'
import AppLayout from '../components/AppLayout.jsx'
import { useAppData } from '../context/useAppData.js'

function SupportPage() {
  const { supportRequests, submitSupportRequest } = useAppData()
  const [form, setForm] = useState({
    title: 'Aide médicale urgente',
    category: 'Santé',
    amountRequested: '75000',
    priority: 'Élevée',
    notes: 'Je souhaite déposer un dossier pour une hospitalisation.',
  })

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    submitSupportRequest(form)
    setForm({
      title: 'Aide médicale urgente',
      category: 'Santé',
      amountRequested: '75000',
      priority: 'Élevée',
      notes: 'Je souhaite déposer un dossier pour une hospitalisation.',
    })
  }

  const supportStats = [
    { label: 'Demandes ouvertes', value: supportRequests.length, caption: 'Dossiers suivis' },
    { label: 'Délai moyen', value: '72 h', caption: 'Réponse initiale' },
    { label: 'Priorité active', value: 'Médicale', caption: 'Dossier urgent suivi' },
  ]

  return (
    <AppLayout
      title="Entraide"
      subtitle="Demandes de soutien et suivi des dossiers"
    >
      <section className="hero-card">
        <div className="hero-copy">
          <p>Cellule solidarité</p>
          <h2>Accompagnement communautaire</h2>
          <p>Déclarez une urgence, suivez votre dossier et recevez les mises à jour clés.</p>
        </div>
        <div className="hero-metrics">
          <strong>Assistance 7j/7</strong>
          <p>Canal prioritaire pour les besoins médicaux et familiaux.</p>
        </div>
      </section>

      <section className="stat-grid" aria-label="Indicateurs entraide">
        {supportStats.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <p>{stat.label}</p>
            <strong>{stat.value}</strong>
            <span>{stat.caption}</span>
          </article>
        ))}
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Nouvelle demande</p>
            <h2>Déclarer un besoin de solidarité</h2>
          </div>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Titre
            <input name="title" value={form.title} onChange={handleChange} />
          </label>
          <label>
            Catégorie
            <select name="category" value={form.category} onChange={handleChange}>
              <option>Santé</option>
              <option>Éducation</option>
              <option>Solidarité</option>
              <option>Urgence familiale</option>
            </select>
          </label>
          <label>
            Montant demandé
            <input
              name="amountRequested"
              type="number"
              min="0"
              step="500"
              value={form.amountRequested}
              onChange={handleChange}
            />
          </label>
          <label>
            Priorité
            <select name="priority" value={form.priority} onChange={handleChange}>
              <option>Élevée</option>
              <option>Moyenne</option>
              <option>Normale</option>
            </select>
          </label>
          <label className="full-width">
            Description
            <textarea
              name="notes"
              rows="4"
              value={form.notes}
              onChange={handleChange}
            />
          </label>
          <button className="primary-button" type="submit">
            Envoyer au comité
          </button>
        </form>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Dossiers membres</p>
            <h2>Suivi des demandes</h2>
          </div>
          <span className="tag">{supportRequests.length} dossiers</span>
        </div>
        <div className="timeline-list">
          {supportRequests.map((request) => (
            <article className="request-card" key={request.id}>
              <div className="split-row">
                <strong>{request.title}</strong>
                <span>{request.category}</span>
              </div>
              <div className="split-row">
                <strong>{request.status}</strong>
                <span>{request.submittedAt || request.updatedAt}</span>
              </div>
              <p>{request.notes || request.summary}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Parcours recommandé</p>
            <h2>Étapes de traitement</h2>
          </div>
        </div>
        <div className="timeline-list">
          <article>
            <strong>Déclaration</strong>
            <p>Soumission de la demande avec pièces essentielles et contact du référent.</p>
          </article>
          <article>
            <strong>Validation</strong>
            <p>Étude du comité social et orientation vers le fonds ou les partenaires adaptés.</p>
          </article>
          <article>
            <strong>Décaissement</strong>
            <p>Notification du membre puis versement ou mise en relation avec l’appui prévu.</p>
          </article>
        </div>
      </section>
    </AppLayout>
  )
}

export default SupportPage
