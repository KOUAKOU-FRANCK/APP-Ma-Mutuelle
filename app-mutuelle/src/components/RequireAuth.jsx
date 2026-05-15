import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function RequireAuth({ children, role }) {
  const { isLoading, profile, isAuthenticated } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="loading-screen">
        <p>Chargement de votre espace...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (role && profile?.role !== role) {
    return <Navigate to="/" replace />
  }

  return children
}

export default RequireAuth
