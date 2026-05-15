import AppLayout from '../components/AppLayout.jsx'
import { useAppData } from '../context/useAppData.js'
import { formatMoney } from '../lib/formatters.js'
import { downloadCsv, downloadPdf } from '../lib/downloads.js'

function FinancialReportsPage() {
  const {
    memberDirectory,
    pendingPayments,
    recentPayments,
    reports,
    supportRequests,
  } = useAppData()

  const totalCollected = recentPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const pendingTotal = pendingPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const supportTotal = supportRequests.reduce((sum, request) => sum + Number(request.amountRequested || 0), 0)

  const exportPaymentsCsv = () => {
    downloadCsv('rapport-paiements.csv', recentPayments.map((payment) => ({
      Membre: payment.memberName || '',
      Periode: payment.month || '',
      Montant: payment.amount || 0,
      Canal: payment.method || '',
      Reference: payment.reference || '',
      Statut: payment.status || '',
      Date: payment.paidAt || '',
    })))
  }

  const exportFinancialPdf = () => {
    downloadPdf(
      'rapport-financier.pdf',
      'Rapport financier de la mutuelle',
      [
        `Membres actifs: ${memberDirectory.length}`,
        `Cotisations validees: ${recentPayments.length}`,
        `Montant total encaisse: ${formatMoney(totalCollected)}`,
        `Montant en attente: ${formatMoney(pendingTotal)}`,
        `Montant sollicite entraide: ${formatMoney(supportTotal)}`,
        'Dernieres cotisations:',
        ...recentPayments.slice(0, 10).map(
          (payment) => `${payment.memberName} | ${payment.month} | ${formatMoney(payment.amount)} | ${payment.status}`,
        ),
      ],
    )
  }

  return (
    <AppLayout title="Rapports financiers" subtitle="Export PDF/CSV et suivi des bilans">
      <section className="hero-card">
        <div className="hero-copy">
          <p>Pilotage financier</p>
          <h2>Analyse des cotisations et de la solidarité</h2>
          <p>
            Ce tableau rassemble les encaissements, les demandes en attente et les
            bilans créés par le bureau.
          </p>
        </div>
        <div className="hero-metrics">
          <strong>{formatMoney(totalCollected)}</strong>
          <p>Total encaissé</p>
          <p>{reports.length} rapports enregistrés</p>
        </div>
      </section>

      <section className="stat-grid" aria-label="Indicateurs financiers">
        <article className="stat-card">
          <p>Membres</p>
          <strong>{memberDirectory.length}</strong>
          <span>Profils actifs et inscrits</span>
        </article>
        <article className="stat-card">
          <p>Cotisations validées</p>
          <strong>{recentPayments.length}</strong>
          <span>Versements confirmés</span>
        </article>
        <article className="stat-card">
          <p>En attente</p>
          <strong>{pendingPayments.length}</strong>
          <span>Demandes à traiter</span>
        </article>
        <article className="stat-card">
          <p>Entraide</p>
          <strong>{supportRequests.length}</strong>
          <span>Dossiers ouverts ou clos</span>
        </article>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Exports</p>
            <h2>Sorties téléchargeables</h2>
          </div>
        </div>
        <div className="action-row">
          <button className="primary-button" type="button" onClick={exportFinancialPdf}>
            Export PDF
          </button>
          <button className="secondary-button" type="button" onClick={exportPaymentsCsv}>
            Export CSV
          </button>
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Rapports sauvegardés</p>
            <h2>Historique des bilans</h2>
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

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Détails</p>
            <h2>Dernières cotisations</h2>
          </div>
        </div>
        <div className="timeline-list">
          {recentPayments.map((payment) => (
            <article key={payment.id}>
              <strong>{payment.memberName}</strong>
              <p>
                {payment.month} - {formatMoney(payment.amount)}
              </p>
              <span>
                {payment.method} | {payment.status}
              </span>
            </article>
          ))}
        </div>
      </section>
    </AppLayout>
  )
}

export default FinancialReportsPage
