import { useState } from 'react'
import AppLayout from '../components/AppLayout.jsx'
import { useAppData } from '../context/useAppData.js'

function NewsPage() {
  const { newsFeed, upcomingEvents, publishNews } = useAppData()
  const [form, setForm] = useState({
    title: 'Annonce de bureau',
    category: 'Vie associative',
    summary: 'Nouvelle information importante à destination des adhérents.',
    audience: 'Tous les adhérents',
  })

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    publishNews(form)
    setForm({
      title: 'Annonce de bureau',
      category: 'Vie associative',
      summary: 'Nouvelle information importante à destination des adhérents.',
      audience: 'Tous les adhérents',
    })
  }

  return (
    <AppLayout
      title="Actualités"
      subtitle="Informations, annonces et rendez-vous"
    >
      <section className="hero-card">
        <div className="hero-copy">
          <p>Vie de la mutuelle</p>
          <h2>Restez informé en temps réel</h2>
          <p>Communiqués, campagnes de prévention et événements de proximité.</p>
        </div>
        <div className="hero-metrics">
          <strong>{upcomingEvents.length} rendez-vous</strong>
          <p>Programmés ce mois-ci dans votre réseau communautaire.</p>
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Publier une actualité</p>
            <h2>Communication du bureau</h2>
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
              <option>Vie associative</option>
              <option>Cotisations</option>
              <option>Santé communautaire</option>
              <option>Administration</option>
            </select>
          </label>
          <label className="full-width">
            Résumé
            <textarea
              name="summary"
              rows="4"
              value={form.summary}
              onChange={handleChange}
            />
          </label>
          <label>
            Audience
            <input name="audience" value={form.audience} onChange={handleChange} />
          </label>
          <button className="primary-button" type="submit">
            Publier l'annonce
          </button>
        </form>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>À la une</p>
            <h2>Dernières annonces</h2>
          </div>
          <span className="tag">{newsFeed.length} posts</span>
        </div>
        <div className="timeline-list">
          {newsFeed.map((item) => (
            <article className="news-card" key={item.id}>
              <div className="split-row">
                <strong>{item.title}</strong>
                <span>{item.publishedAt}</span>
              </div>
              <p>{item.summary || item.excerpt}</p>
              <span>{item.category}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p>Agenda</p>
            <h2>Prochains événements</h2>
          </div>
        </div>
        <div className="timeline-list">
          {upcomingEvents.map((event) => (
            <article className="news-card" key={event.title}>
              <div className="split-row">
                <strong>{event.title}</strong>
                <span>{event.date}</span>
              </div>
              <p>{event.description}</p>
              <span>{event.location}</span>
            </article>
          ))}
        </div>
      </section>
    </AppLayout>
  )
}

export default NewsPage
