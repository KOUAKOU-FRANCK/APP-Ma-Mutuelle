import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function LoginPage() {
  const navigate = useNavigate()
  const { error, isAuthenticated, signIn, signInDemo, signUp } = useAuth()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({
    fullName: '',
    identifier: '',
    password: '',
  })
  const [localError, setLocalError] = useState('')
  const [forgotHint, setForgotHint] = useState('')

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleForgotPassword = () => {
    setForgotHint('Contacte le bureau de la mutuelle pour réinitialiser ton mot de passe.')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLocalError('')

    if (mode === 'login') {
      const { error: authError } = await signIn({
        identifier: form.identifier,
        password: form.password,
      })

      if (authError) {
        setLocalError(authError.message)
      }
      return
    }

    const { error: signUpError } = await signUp({
      fullName: form.fullName,
      email: form.identifier,
      password: form.password,
    })

    if (signUpError) {
      setLocalError(signUpError.message)
    }
  }

  return (
    <div className="login-shell auth-shell">
      <section className="auth-layout">
        <aside className="auth-hero">
          <span className="tag">Mutuelle digitale</span>
          <h1>Votre espace sécurisé de membre et de bureau</h1>
          <p>
            Connectez-vous avec votre email ou votre téléphone pour suivre vos cotisations,
            vos demandes et vos rapports.
          </p>

          <div className="auth-points">
            <article>
              <strong>Membre</strong>
              <span>Consulte ses paiements, ses demandes et ses notifications.</span>
            </article>
            <article>
              <strong>Admin</strong>
              <span>Valide, ajoute, publie et suit les rapports de la mutuelle.</span>
            </article>
          </div>

          <div className="auth-stats">
            <article>
              <strong>24/7</strong>
              <span>Accès continu</span>
            </article>
            <article>
              <strong>100%</strong>
              <span>Suivi centralisé</span>
            </article>
            <article>
              <strong>2 profils</strong>
              <span>Membre et admin</span>
            </article>
          </div>
        </aside>

        <div className="auth-panel">
          <div className="login-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => {
                setMode('login')
                setLocalError('')
                setForgotHint('')
              }}
            >
              Connexion
            </button>
            <button
              type="button"
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => {
                setMode('signup')
                setLocalError('')
                setForgotHint('')
              }}
            >
              Inscription
            </button>
          </div>

          <div className="auth-card">
            <div className="auth-card-head">
              <p>{mode === 'login' ? 'Se connecter' : 'Créer un compte membre'}</p>
              <h2>{mode === 'login' ? 'Accès membre et admin' : 'Inscription rapide'}</h2>
            </div>

            <form className="form-grid" onSubmit={handleSubmit}>
              {mode === 'signup' ? (
                <label className="full-width">
                  Nom complet
                  <input
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Ex: Aminata Koné"
                  />
                </label>
              ) : null}

              <label className="full-width">
                Email ou téléphone
                <input
                  name="identifier"
                  type="text"
                  inputMode="email"
                  value={form.identifier}
                  onChange={handleChange}
                  placeholder="exemple@domaine.com ou +225..."
                />
              </label>

              <label className="full-width">
                Mot de passe
                <input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Votre mot de passe"
                />
              </label>

              {mode === 'login' ? (
                <button className="link-button full-width" type="button" onClick={handleForgotPassword}>
                  Mot de passe oublié ?
                </button>
              ) : null}

              {forgotHint ? <p className="muted full-width">{forgotHint}</p> : null}

              {(error || localError) ? (
                <p className="form-error full-width">{localError || error}</p>
              ) : null}

              <button className="primary-button full-width" type="submit">
                {mode === 'login' ? 'Se connecter' : 'Créer le compte membre'}
              </button>
            </form>

            <div className="demo-box">
              <strong>Accès rapides</strong>
              <div className="demo-actions">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => signInDemo('member')}
                >
                  Entrer comme membre
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => signInDemo('admin')}
                >
                  Entrer comme admin
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default LoginPage
