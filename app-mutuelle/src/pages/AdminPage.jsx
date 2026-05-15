import { useState } from 'react'
import AppLayout from '../components/AppLayout.jsx'
import { useAppData } from '../context/useAppData.js'
import { formatMoney } from '../lib/formatters.js'

function AdminPage() {
  const {
    addMember,
    adminSummary,
    dataError,
    isLoadingData,
    memberDirectory,
    pendingPayments,
    reports,
    recentPayments,
    supportRequests,
    createReport,
    validatePayment,
  } = useAppData()
  const [memberForm, setMemberForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'member',
    community: 'Mutuelle Communautaire de Yopougon',
    neighborhood: '',
    beneficiaryCount: '0',
    monthlyContribution: '5000',
    contributionStatus: 'À jour',
    nextDueDate: '',
    solidarityLevel: '',
    outstandingBalance: '0 FCFA',
  })
  const [memberSubmitError, setMemberSubmitError] = useState('')
  const [memberSubmitSuccess, setMemberSubmitSuccess] = useState('')
  const [reportForm, setReportForm] = useState({
    title: 'Rapport financier du mois',
    period: 'Avril 2026',
    summary: 'Résumé des cotisations, paiements validés et aides distribuées.',
  })

  const handleMemberChange = (event) => {
    const { name, value } = event.target
    setMemberForm((current) => ({ ...current, [name]: value }))
  }

  const handleMemberSubmit = async (event) => {
    event.preventDefault()
    setMemberSubmitError('')
    setMemberSubmitSuccess('')

    try {
      await addMember(memberForm)
      setMemberForm({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        role: 'member',
        community: 'Mutuelle Communautaire de Yopougon',
        neighborhood: '',
        beneficiaryCount: '0',
        monthlyContribution: '5000',
        contributionStatus: 'À jour',
        nextDueDate: '',
        solidarityLevel: '',
        outstandingBalance: '0 FCFA',
      })
      setMemberSubmitSuccess('Le membre a été ajouté avec succès.')
    } catch (error) {
      setMemberSubmitError(error.message)
    }
  }

  const validatedTotal = recentPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

  const handleReportChange = (event) => {
    const { name, value } = event.target
    setReportForm((current) => ({ ...current, [name]: value }))
  }

  const handleReportSubmit = async (event) => {
    event.preventDefault()
    await createReport(reportForm)
    setReportForm({
      title: 'Rapport financier du mois',
      period: 'Avril 2026',
      summary: 'Résumé des cotisations, paiements validés et aides distribuées.',
    })
  }

  return (
    <AppLayout title="Bureau" subtitle="Validation, pilotage et administration">
      <section className="hero-card">
        <div className="hero-copy">
          <p>Espace administrateur</p>
          <h2>Contrôle des cotisations et de la solidarité</h2>
          <p>
            Cette vue reprend la logique du cahier des charges: membres, paiements,
            annonces et validation hiérarchique.
          </p>
        </div>
        <div className="hero-metrics">
          <strong>{pendingPayments.length} paiements à traiter</strong>
          <p>{supportRequests.length} demandes d'entraide suivies</p>
        </div>
      </section>

      {dataError ? (
        <section className="section-card">
          <p className="form-error">{dataError}</p>
        </section>
      ) : null}

      <section className="stat-grid" aria-label="Indicateurs administrateur">
        {adminSummary.map((item) => (
          <article className="stat-card" key={item.label}>
            <p>{item.label}</p>
            <strong>{item.value}</strong>
            <span>{item.caption}</span>
          </article>
        ))}
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Validation hiérarchique</p>
            <h2>Paiements en attente</h2>
          </div>
          <span className="tag">{pendingPayments.length} à examiner</span>
        </div>
        <div className="timeline-list">
          {pendingPayments.map((payment) => (
            <article className="request-card" key={payment.id}>
              <div className="split-row">
                <strong>{payment.memberName}</strong>
                <span>{payment.submittedAt}</span>
              </div>
              <div className="split-row">
                <span>{payment.period}</span>
                <strong>{formatMoney(payment.amount)}</strong>
              </div>
              <p>
                {payment.method} - {payment.reference}
              </p>
              <div className="action-row">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => validatePayment(payment.id, 'Rejeté')}
                >
                  Rejeter
                </button>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => validatePayment(payment.id, 'Payée')}
                >
                  Valider
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Base de membres</p>
            <h2>Profils enregistrés</h2>
          </div>
          <span className="tag">{memberDirectory.length} comptes</span>
        </div>
        <div className="timeline-list">
          {memberDirectory.map((member) => (
            <article className="news-card" key={member.id}>
              <div className="split-row">
                <strong>{member.fullName}</strong>
                <span>{member.userType}</span>
              </div>
              <p>
                {member.neighborhood} - {member.contributionStatus}
              </p>
              <span>
                {member.phone} | {member.email}
              </span>
            </article>
          ))}
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Formulaire de contact</p>
            <h2>Ajouter un membre</h2>
          </div>
        </div>
        {memberSubmitError ? <p className="form-error">{memberSubmitError}</p> : null}
        {memberSubmitSuccess ? <p className="muted">{memberSubmitSuccess}</p> : null}
        <form className="form-grid" onSubmit={handleMemberSubmit}>
          <label>
            Nom complet
            <input name="fullName" value={memberForm.fullName} onChange={handleMemberChange} />
          </label>
          <label>
            E-mail
            <input name="email" type="email" value={memberForm.email} onChange={handleMemberChange} />
          </label>
          <label>
            Téléphone
            <input name="phone" value={memberForm.phone} onChange={handleMemberChange} />
          </label>
          <label>
            Mot de passe initial
            <input
              name="password"
              type="text"
              value={memberForm.password}
              onChange={handleMemberChange}
              placeholder="Laisser vide pour le mot de passe par défaut"
            />
          </label>
          <label>
            Rôle
            <select name="role" value={memberForm.role} onChange={handleMemberChange}>
              <option value="member">Membre</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <label>
            Quartier
            <input name="neighborhood" value={memberForm.neighborhood} onChange={handleMemberChange} />
          </label>
          <label>
            Communauté
            <input name="community" value={memberForm.community} onChange={handleMemberChange} />
          </label>
          <label>
            Nombre de bénéficiaires
            <input
              name="beneficiaryCount"
              type="number"
              min="0"
              value={memberForm.beneficiaryCount}
              onChange={handleMemberChange}
            />
          </label>
          <label>
            Cotisation
            <input
              name="monthlyContribution"
              type="number"
              value={memberForm.monthlyContribution}
              onChange={handleMemberChange}
            />
          </label>
          <label>
            Statut de cotisation
            <select name="contributionStatus" value={memberForm.contributionStatus} onChange={handleMemberChange}>
              <option>À jour</option>
              <option>En retard</option>
              <option>Suspendu</option>
            </select>
          </label>
          <label>
            Prochaine échéance
            <input name="nextDueDate" type="date" value={memberForm.nextDueDate} onChange={handleMemberChange} />
          </label>
          <label className="full-width">
            Niveau de solidarité
            <input
              name="solidarityLevel"
              value={memberForm.solidarityLevel}
              onChange={handleMemberChange}
              placeholder="Ex: Cotisant régulier, membre relais, famille prioritaire"
            />
          </label>
          <button className="primary-button full-width" type="submit">
            Ajouter le membre
          </button>
        </form>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Rapports</p>
            <h2>Créer un bilan</h2>
          </div>
        </div>
        <form className="form-grid" onSubmit={handleReportSubmit}>
          <label>
            Titre
            <input name="title" value={reportForm.title} onChange={handleReportChange} />
          </label>
          <label>
            Période
            <input name="period" value={reportForm.period} onChange={handleReportChange} />
          </label>
          <label className="full-width">
            Résumé
            <textarea
              name="summary"
              rows="4"
              value={reportForm.summary}
              onChange={handleReportChange}
            />
          </label>
          <button className="primary-button full-width" type="submit">
            Enregistrer le rapport
          </button>
        </form>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Rapports</p>
            <h2>Résumé mensuel</h2>
          </div>
        </div>
        <div className="info-grid">
          <article className="mini-panel">
            <span>Total validé</span>
            <strong>{formatMoney(validatedTotal)}</strong>
            <p>{recentPayments.length} versements enregistrés</p>
          </article>
          <article className="mini-panel">
            <span>Dossiers entraide</span>
            <strong>{supportRequests.length}</strong>
            <p>Demandes suivies par le bureau</p>
          </article>
          <article className="mini-panel">
            <span>Paiements à examiner</span>
            <strong>{pendingPayments.length}</strong>
            <p>{isLoadingData ? 'Chargement...' : 'Liste courante'}</p>
          </article>
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Historique</p>
            <h2>Rapports sauvegardés</h2>
          </div>
          <span className="tag">{reports.length} documents</span>
        </div>
        <div className="timeline-list">
          {reports.map((report) => (
            <article key={report.id}>
              <strong>{report.title}</strong>
              <p>{report.period}</p>
              <span>{report.createdAt}</span>
            </article>
          ))}
        </div>
      </section>
    </AppLayout>
  )
}

export default AdminPage
