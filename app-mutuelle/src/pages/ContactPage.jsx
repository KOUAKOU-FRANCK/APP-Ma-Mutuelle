import { useState } from 'react'
import AppLayout from '../components/AppLayout.jsx'
import { useAuth } from '../context/useAuth.js'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

function generateReference() {
  return 'REF-' + Math.random().toString(36).substr(2, 9).toUpperCase()
}

export default function ContactPage() {
  const { profile } = useAuth()
  const [form, setForm] = useState({
    name: profile?.fullName || '',
    email: profile?.email || '',
    message: '',
    reference: generateReference(),
  })
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      if (isSupabaseConfigured) {
        const { error: insertError } = await supabase.from('contact_messages').insert([
          {
            name: form.name,
            email: form.email,
            message: form.message,
            reference: form.reference,
            created_by: profile?.authUserId || null,
          },
        ])

        if (insertError) {
          throw insertError
        }
      }

      setSuccess(true)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AppLayout title="Contact" subtitle="Formulaire de contact">
      <section className="section-card">
        <h2>Nous contacter</h2>
        {success ? (
          <div className="success-message">
            Merci pour votre message. Votre numéro de référence est <strong>{form.reference}</strong>.
          </div>
        ) : (
          <form className="form-grid" onSubmit={handleSubmit}>
            <label>
              Nom
              <input name="name" value={form.name} onChange={handleChange} required />
            </label>
            <label>
              Email
              <input name="email" type="email" value={form.email} onChange={handleChange} required />
            </label>
            <label className="full-width">
              Message
              <textarea name="message" rows="4" value={form.message} onChange={handleChange} required />
            </label>
            <label>
              Numéro de référence
              <input name="reference" value={form.reference} readOnly />
            </label>
            <button className="primary-button" type="submit">Envoyer</button>
            {error && <div className="error-message">{error}</div>}
          </form>
        )}
      </section>
    </AppLayout>
  )
}
