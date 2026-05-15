import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

const memberNavigationItems = [
  { to: '/dashboard', label: 'Accueil', icon: '⌂' },
  { to: '/cotisations', label: 'Cotisations', icon: '€' },
  { to: '/entraide', label: 'Entraide', icon: '♥' },
  { to: '/actualites', label: 'Actualités', icon: '✦' },
]

const adminNavigationItems = [
  ...memberNavigationItems,
  { to: '/bureau', label: 'Bureau', icon: '▣' },
  { to: '/rapports', label: 'Rapports', icon: '≡' },
]

function AppLayout({ title, subtitle, children }) {
  const { profile, signOut } = useAuth()
  const navigationItems = profile?.role === 'admin' ? adminNavigationItems : memberNavigationItems

  return (
    <div className="app-shell">
      <header className="topbar">
        <span className="brand-badge">
          <strong>MC</strong>
          <span>Mutuelle communautaire</span>
        </span>
        <div className="topbar-copy">
          <h1>{title}</h1>
          {subtitle ? <span>{subtitle}</span> : null}
        </div>
        <div className="topbar-user">
          <strong>{profile?.fullName || 'Visiteur'}</strong>
          <span>{profile?.role === 'admin' ? 'Profil admin' : 'Profil membre'}</span>
          <button className="secondary-button" type="button" onClick={signOut}>
            Déconnexion
          </button>
        </div>
      </header>

      <main>{children}</main>

      <nav className="bottom-nav" aria-label="Navigation principale">
        {navigationItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <span aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default AppLayout
