import { Link } from 'react-router-dom'
import AppLayout from '../components/AppLayout.jsx'
import { useAppData } from '../context/useAppData.js'
import { formatMoney } from '../lib/formatters.js'

function MemberDashboard() {
  const {
    dashboardStats,
    memberProfile,
    recentPayments,
    supportRequests,
    upcomingEvents,
  } = useAppData()

  const latestPayment = recentPayments[0]
  const latestRequest = supportRequests[0]

  return (
    <AppLayout
      title={`Bonjour ${memberProfile.fullName.split(' ')[0]}`}
      subtitle="Espace membre et suivi de la mutuelle"
    >
      <section className="hero-card">
        <div className="hero-copy">
          <p>{memberProfile.role}</p>
          <h2>{memberProfile.fullName}</h2>
          <p>{memberProfile.community}</p>
          <div className="hero-actions">
            <Link className="pill-button" to="/cotisations">
              Déclarer un paiement
            </Link>
            <Link className="pill-button" to="/entraide">
              Demander de l'aide
            </Link>
            <Link className="pill-button" to="/bureau">
              Espace bureau
            </Link>
          </div>
        </div>
        <div className="hero-metrics">
          <strong>{memberProfile.contributionStatus}</strong>
          <p>Matricule : {memberProfile.id}</p>
          <p>Prochaine échéance : {memberProfile.nextDueDate}</p>
          <span>{memberProfile.solidarityLevel}</span>
        </div>
      </section>

      <section className="stat-grid" aria-label="Indicateurs principaux">
        {dashboardStats.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <p>{stat.label}</p>
            <strong>{stat.value}</strong>
            <span>{stat.detail || stat.caption}</span>
          </article>
        ))}
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Cotisation du mois</p>
            <h2>{formatMoney(memberProfile.monthlyContribution)}</h2>
          </div>
          <span className="tag">{memberProfile.contributionStatus}</span>
        </div>
        <div className="info-grid">
          <article className="mini-panel">
            <span>Dernier versement</span>
            <strong>{formatMoney(latestPayment.amount)}</strong>
            <p>{latestPayment.paidAt}</p>
          </article>
          <article className="mini-panel">
            <span>Canal</span>
            <strong>{latestPayment.method}</strong>
            <p>{latestPayment.reference}</p>
          </article>
          <article className="mini-panel">
            <span>Solde restant</span>
            <strong>{memberProfile.outstandingBalance}</strong>
            <p>Échéance du {memberProfile.nextDueDate}</p>
          </article>
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Suivi entraide</p>
            <h2>Votre dossier le plus récent</h2>
          </div>
          <span className="tag">{latestRequest.status}</span>
        </div>
        <article className="request-card">
          <div className="split-row">
            <strong>{latestRequest.title}</strong>
            <span>{latestRequest.category}</span>
          </div>
          <div className="split-row">
            <strong>{latestRequest.status}</strong>
            <span>{latestRequest.updatedAt}</span>
          </div>
          <p>{latestRequest.notes || latestRequest.summary}</p>
        </article>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Événements à venir</p>
            <h2>Agenda communautaire</h2>
          </div>
          <span className="tag">{upcomingEvents.length} événements</span>
        </div>
        <div className="timeline-list">
          {upcomingEvents.slice(0, 3).map((event) => (
            <article key={event.title}>
              <strong>{event.date}</strong>
              <p>{event.title}</p>
              <span>{event.location}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Mes paiements</p>
            <h2>Historique récent</h2>
          </div>
        </div>
        <div className="timeline-list">
          {recentPayments.slice(0, 3).map((payment) => (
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
    </AppLayout>
  )
}

export default MemberDashboard
