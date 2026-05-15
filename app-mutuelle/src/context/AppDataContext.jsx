import { useCallback, useEffect, useState } from 'react'
import {
  adminSummary as demoAdminSummary,
  dashboardStats as demoDashboardStats,
  memberDirectory as demoMemberDirectory,
  memberProfile as demoMemberProfile,
  newsFeed as demoNewsFeed,
  paymentTypes as demoPaymentTypes,
  pendingPayments as demoPendingPayments,
  recentPayments as demoRecentPayments,
  reports as demoReports,
  supportRequests as demoSupportRequests,
  upcomingEvents as demoUpcomingEvents,
} from '../lib/mockData.js'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { formatMoney } from '../lib/formatters.js'
import { AppDataContext } from './appDataContext.js'
import { useAuth } from './useAuth.js'

function buildId(prefix) {
  return `${prefix}-${Date.now().toString(36)}`
}

function makeInitials(fullName) {
  return String(fullName || 'Mutuelle')
    .split(' ')
    .map((part) => part.trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'MC'
}

function safeInitials(value) {
  return makeInitials(String(value || 'Mutuelle'))
}

function isValidDate(value) {
  const date = new Date(value)
  return !Number.isNaN(date.getTime())
}

function formatDateLabel(value) {
  if (!value) {
    return ''
  }

  if (!isValidDate(value)) {
    return String(value)
  }

  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
}

function formatDateTimeLabel(value) {
  if (!value) {
    return ''
  }

  if (!isValidDate(value)) {
    return String(value)
  }

  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function normalizeContributionStatus(status) {
  const value = String(status || '').toLowerCase()

  if (value.includes('retard')) {
    return 'En retard'
  }

  if (value.includes('suspend')) {
    return 'Suspendu'
  }

  return 'À jour'
}

function normalizePaymentStatus(status) {
  const value = String(status || '').toLowerCase()

  if (value.includes('valide') || value.includes('pay') || value.includes('ok')) {
    return 'Payée'
  }

  if (value.includes('refus') || value.includes('rej')) {
    return 'Rejeté'
  }

  return 'En attente'
}

function paymentStatusToDb(status) {
  const value = String(status || '').toLowerCase()

  if (value.includes('rejet')) {
    return 'refuse'
  }

  if (value.includes('pay') || value.includes('valid')) {
    return 'valide'
  }

  return 'en_attente'
}

function normalizeSupportStatus(status) {
  const value = String(status || '').toLowerCase()

  if (value.includes('appr')) {
    return 'Approuvée'
  }

  if (value.includes('refus') || value.includes('rej')) {
    return 'Refusée'
  }

  if (value.includes('clot') || value.includes('clos')) {
    return 'Clôturée'
  }

  return 'En étude'
}

function supportStatusToDb(status) {
  const value = String(status || '').toLowerCase()

  if (value.includes('refus') || value.includes('rej')) {
    return 'refuse'
  }

  if (value.includes('appr')) {
    return 'approuve'
  }

  return 'en_attente'
}

function normalizeProfileRow(row, fallback = {}) {
  if (!row) {
    return null
  }

  const fullName = row.full_name || row.fullName || fallback.fullName || row.email || 'Utilisateur'
  const authUserId = row.user_id || row.auth_user_id || fallback.authUserId || row.id

  return {
    id: row.member_number || row.id || authUserId,
    authUserId,
    fullName,
    role: row.role === 'admin' ? 'admin' : 'member',
    userType: row.role === 'admin' ? 'Administrateur' : 'Membre',
    email: row.email || fallback.email || '',
    phone: row.phone || fallback.phone || '',
    community: row.community || 'Mutuelle Communautaire de Yopougon',
    neighborhood: row.neighborhood || '',
    beneficiaryCount: Number(row.beneficiary_count || 0),
    monthlyContribution: Number(row.monthly_contribution || 5000),
    contributionStatus: normalizeContributionStatus(row.contribution_status),
    nextDueDate: formatDateLabel(row.next_due_date || fallback.nextDueDate),
    joinDate: formatDateLabel(row.join_date || fallback.joinDate),
    solidarityLevel: row.solidarity_level || '',
    outstandingBalance: row.outstanding_balance || '0 FCFA',
    avatarInitials: row.avatar_initials || makeInitials(fullName),
    memberNumber: row.member_number || `MEM-${String(authUserId || row.id || '').slice(0, 8)}`,
    statut: row.statut || 'actif',
  }
}

function normalizePaymentTypeRow(row) {
  return {
    id: row.id,
    label: row.libelle || row.label || 'Cotisation',
    amount: Number(row.montant_fixe || row.amount || 0),
    periodicity: row.periodicite || row.periodicity || 'Mensuelle',
    description:
      row.description || `${row.periodicite || row.periodicity || 'Mensuelle'} - ${formatMoney(row.montant_fixe || row.amount || 0)}`,
  }
}

function normalizePaymentRow(row) {
  return {
    id: row.id,
    userId: row.user_id || null,
    memberName: row.member_name || row.memberName || '',
    period: row.period || row.month || '',
    amount: Number(row.montant || row.amount || 0),
    method: row.method || row.payment_type || row.operator || '',
    operator: row.payment_type || row.method || '',
    reference: row.reference || '',
    submittedAt: formatDateTimeLabel(row.submitted_at || row.date || row.created_at),
    paidAt: formatDateLabel(row.validated_at || row.submitted_at || row.date || row.created_at),
    proofUrl: row.proof_url || '',
    status: normalizePaymentStatus(row.statut_validation || row.status),
    rawStatus: row.statut_validation || row.status || 'en_attente',
    typeId: row.type_id || null,
    validatedBy: row.validated_by || null,
  }
}

function normalizeSupportRow(row) {
  return {
    id: row.id,
    title: row.titre || row.title || row.motif || 'Demande de solidarité',
    category: row.category || 'Solidarité',
    requester: row.requester || row.full_name || '',
    amountRequested: Number(row.montant || row.amount_requested || 0),
    submittedAt: formatDateLabel(row.created_at || row.submitted_at),
    updatedAt: formatDateLabel(row.updated_at),
    status: normalizeSupportStatus(row.statut || row.status),
    rawStatus: row.statut || row.status || 'en_attente',
    priority: row.priority || 'Normale',
    currentStep: row.current_step || '',
    notes: row.notes || '',
    summary: row.summary || row.notes || '',
    pieceJointeUrl: row.piece_jointe_url || '',
    commentaireAdmin: row.commentaire_admin || '',
  }
}

function normalizeNewsRow(row) {
  return {
    id: row.id,
    title: row.titre || row.title || 'Annonce',
    category: row.category || 'Vie associative',
    publishedAt: formatDateLabel(row.created_at || row.published_at),
    excerpt: row.summary || row.contenu || '',
    summary: row.summary || row.contenu || '',
    audience: row.audience || 'Tous les adhérents',
    imageUrl: row.image_url || '',
  }
}

function normalizeEventRow(row) {
  return {
    id: row.id,
    title: row.title || 'Événement',
    date: row.date || formatDateLabel(row.start_at),
    time: row.time || '',
    location: row.location || '',
    description: row.description || '',
  }
}

function normalizeReportRow(row) {
  return {
    id: row.id,
    title: row.title || 'Rapport',
    period: row.period || '',
    summary: row.summary || '',
    createdAt: formatDateLabel(row.created_at),
  }
}

function normalizeNotificationRow(row) {
  return {
    id: row.id,
    title: row.title || 'Notification',
    body: row.message || row.body || '',
    kind: row.kind || 'info',
    isRead: Boolean(row.is_read),
    createdAt: formatDateTimeLabel(row.created_at),
    relatedTable: row.related_table || '',
    relatedId: row.related_id || null,
  }
}

function buildDashboardStats(profile, payments, supportRequests, notifications) {
  const totalPaid = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

  return [
    {
      id: 'statut',
      label: 'Statut',
      value: profile?.contributionStatus === 'En retard' ? '❌ en retard' : '✅ à jour',
      detail: `Dernière mise à jour ${profile?.joinDate || 'aujourd’hui'}`,
      trend: 'stable',
      status: profile?.contributionStatus === 'En retard' ? 'warning' : 'success',
    },
    {
      id: 'total-cotise',
      label: 'Total cotisé',
      value: formatMoney(totalPaid),
      detail: `${payments.length} paiement${payments.length > 1 ? 's' : ''} validé${payments.length > 1 ? 's' : ''}`,
      trend: 'up',
      status: 'info',
    },
    {
      id: 'echeance',
      label: 'Prochaine échéance',
      value: profile?.nextDueDate || 'À définir',
      detail: `Cotisation mensuelle : ${formatMoney(profile?.monthlyContribution || 0)}`,
      trend: 'neutral',
      status: 'warning',
    },
    {
      id: 'notifications',
      label: 'Notifications',
      value: String(notifications.filter((item) => !item.isRead).length),
      detail: `${supportRequests.length} demande${supportRequests.length > 1 ? 's' : ''} suivie${supportRequests.length > 1 ? 's' : ''}`,
      trend: 'stable',
      status: 'info',
    },
  ]
}

function buildAdminSummary(memberDirectory, pendingPayments, supportRequests, newsFeed, recentPayments) {
  const activeMembers = memberDirectory.filter((member) => member.statut !== 'inactif').length
  const urgentRequests = supportRequests.filter((request) => request.priority === 'Élevée').length

  return [
    {
      label: 'Membres inscrits',
      value: String(memberDirectory.length),
      caption: `${activeMembers} actifs`,
    },
    {
      label: 'Paiements en attente',
      value: String(pendingPayments.length),
      caption: 'Demandes à valider',
    },
    {
      label: 'Demandes entraide',
      value: String(supportRequests.length),
      caption: `${urgentRequests} urgentes`,
    },
    {
      label: 'Annonces publiées',
      value: String(newsFeed.length),
      caption: `${recentPayments.length} paiements validés`,
    },
  ]
}

async function readFileAsDataUrl(file) {
  if (!(file instanceof File)) {
    return ''
  }

  return await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Impossible de lire le fichier joint'))
    reader.readAsDataURL(file)
  })
}

export function AppDataProvider({ children }) {
  const { profile, session } = useAuth()
  const [memberProfile, setMemberProfile] = useState(demoMemberProfile)
  const [memberDirectory, setMemberDirectory] = useState(demoMemberDirectory)
  const [recentPayments, setRecentPayments] = useState(demoRecentPayments)
  const [pendingPayments, setPendingPayments] = useState(demoPendingPayments)
  const [supportRequests, setSupportRequests] = useState(demoSupportRequests)
  const [newsFeed, setNewsFeed] = useState(demoNewsFeed)
  const [upcomingEvents, setUpcomingEvents] = useState(demoUpcomingEvents)
  const [reports, setReports] = useState(demoReports)
  const [notifications, setNotifications] = useState([])
  const [paymentTypes, setPaymentTypes] = useState(demoPaymentTypes)
  const [dashboardStats, setDashboardStats] = useState(demoDashboardStats)
  const [adminSummary, setAdminSummary] = useState(demoAdminSummary)
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [dataError, setDataError] = useState('')

  const hydrateDemo = useCallback(() => {
    setMemberProfile(demoMemberProfile)
    setMemberDirectory(demoMemberDirectory)
    setRecentPayments(demoRecentPayments)
    setPendingPayments(demoPendingPayments)
    setSupportRequests(demoSupportRequests)
    setNewsFeed(demoNewsFeed)
    setUpcomingEvents(demoUpcomingEvents)
    setReports(demoReports)
    setNotifications([])
    setPaymentTypes(demoPaymentTypes)
    setDashboardStats(demoDashboardStats)
    setAdminSummary(demoAdminSummary)
  }, [])

  const refreshDashboard = useCallback(async () => {
    if (!profile) {
      hydrateDemo()
      setIsLoadingData(false)
      return
    }

    if (!isSupabaseConfigured) {
      const mergedProfile = {
        ...demoMemberProfile,
        ...profile,
        role: profile.role === 'admin' ? 'admin' : 'member',
        userType: profile.role === 'admin' ? 'Administrateur' : 'Membre',
      }

      setMemberProfile(mergedProfile)
      setMemberDirectory(profile.role === 'admin' ? demoMemberDirectory : [mergedProfile])
      setRecentPayments(demoRecentPayments)
      setPendingPayments(demoPendingPayments)
      setSupportRequests(demoSupportRequests)
      setNewsFeed(demoNewsFeed)
      setUpcomingEvents(demoUpcomingEvents)
      setReports(demoReports)
      setNotifications([])
      setPaymentTypes(demoPaymentTypes)
      setDashboardStats(demoDashboardStats)
      setAdminSummary(demoAdminSummary)
      setIsLoadingData(false)
      return
    }

    const authUserId = profile.authUserId || session?.user?.id
    const isAdmin = profile.role === 'admin'

    setIsLoadingData(true)
    setDataError('')

    try {
      const profilesQuery = isAdmin
        ? supabase.from('profiles').select('*').order('created_at', { ascending: false })
        : supabase
            .from('profiles')
            .select('*')
            .eq('user_id', authUserId)
            .limit(1)

      const paymentsQuery = isAdmin
        ? supabase.from('cotisations').select('*').order('created_at', { ascending: false })
        : supabase
            .from('cotisations')
            .select('*')
            .eq('user_id', authUserId)
            .order('created_at', { ascending: false })

      const supportQuery = isAdmin
        ? supabase.from('aides').select('*').order('created_at', { ascending: false })
        : supabase
            .from('aides')
            .select('*')
            .eq('user_id', authUserId)
            .order('created_at', { ascending: false })

      const notificationsQuery = supabase
        .from('notifications')
        .select('*')
        .eq('user_id', authUserId)
        .order('created_at', { ascending: false })

      const [profileResult, paymentTypeResult, paymentsResult, supportResult, newsResult, eventsResult, reportsResult, notificationsResult] =
        await Promise.all([
          profilesQuery,
          supabase.from('types_cotisation').select('*').order('created_at', { ascending: false }),
          paymentsQuery,
          supportQuery,
          supabase.from('annonces').select('*').order('created_at', { ascending: false }),
          supabase.from('events').select('*').order('start_at', { ascending: true }),
          isAdmin
            ? supabase.from('reports').select('*').order('created_at', { ascending: false })
            : Promise.resolve({ data: [], error: null }),
          notificationsQuery,
        ])

      const queryErrors = [
        profileResult.error,
        paymentTypeResult.error,
        paymentsResult.error,
        supportResult.error,
        newsResult.error,
        eventsResult.error,
        reportsResult.error,
        notificationsResult.error,
      ].filter(Boolean)

      if (queryErrors.length > 0) {
        throw queryErrors[0]
      }

      const profileRows = profileResult.data || []
      const typeRows = paymentTypeResult.data || []
      const paymentRows = paymentsResult.data || []
      const supportRows = supportResult.data || []
      const announcementRows = newsResult.data || []
      const eventRows = eventsResult.data || []
      const reportRows = reportsResult.data || []
      const notificationRows = notificationsResult.data || []

      const normalizedProfile = normalizeProfileRow(profileRows[0] || profile, profile)
      const normalizedDirectory = isAdmin
        ? profileRows.map((row) => normalizeProfileRow(row, profile)).filter(Boolean)
        : [normalizedProfile].filter(Boolean)

      const normalizedPaymentTypes = typeRows.length ? typeRows.map(normalizePaymentTypeRow) : demoPaymentTypes
      const normalizedPayments = paymentRows.map(normalizePaymentRow)
      const normalizedRecentPayments = normalizedPayments.filter((payment) => payment.rawStatus === 'valide')
      const normalizedPendingPayments = normalizedPayments.filter((payment) => payment.rawStatus === 'en_attente')
      const normalizedSupportRequests = supportRows.map(normalizeSupportRow)
      const normalizedNewsFeed = announcementRows.map(normalizeNewsRow)
      const normalizedEvents = eventRows.map(normalizeEventRow)
      const normalizedReports = reportRows.map(normalizeReportRow)
      const normalizedNotifications = notificationRows.map(normalizeNotificationRow)

      setMemberProfile(normalizedProfile || demoMemberProfile)
      setMemberDirectory(normalizedDirectory.length ? normalizedDirectory : [normalizedProfile || demoMemberProfile])
      setRecentPayments(normalizedRecentPayments)
      setPendingPayments(normalizedPendingPayments)
      setSupportRequests(normalizedSupportRequests)
      setNewsFeed(normalizedNewsFeed)
      setUpcomingEvents(normalizedEvents)
      setReports(isAdmin ? normalizedReports : [])
      setNotifications(normalizedNotifications)
      setPaymentTypes(normalizedPaymentTypes)
      setDashboardStats(
        buildDashboardStats(
          normalizedProfile || demoMemberProfile,
          normalizedRecentPayments,
          normalizedSupportRequests,
          normalizedNotifications,
        ),
      )
      setAdminSummary(
        buildAdminSummary(
          normalizedDirectory.length ? normalizedDirectory : [normalizedProfile || demoMemberProfile],
          normalizedPendingPayments,
          normalizedSupportRequests,
          normalizedNewsFeed,
          normalizedRecentPayments,
        ),
      )
    } catch (requestError) {
      setDataError(requestError.message)
      hydrateDemo()
    } finally {
      setIsLoadingData(false)
    }
  }, [profile, session?.user?.id, hydrateDemo])

  useEffect(() => {
    refreshDashboard()
  }, [refreshDashboard])

  const submitPayment = async (payload) => {
    const proofUrl = payload.proofFile ? await readFileAsDataUrl(payload.proofFile) : payload.proofUrl || ''
    const record = {
      user_id: profile.authUserId || session?.user?.id,
      member_name: memberProfile.fullName,
      period: payload.period,
      type_id: payload.typeId || null,
      montant: Number(payload.amount || 0),
      payment_type: payload.paymentType || payload.method || 'Cotisation',
      method: payload.method || 'Mobile Money',
      reference: payload.reference || buildId('REF'),
      proof_url: proofUrl,
      statut_validation: 'en_attente',
      date: payload.date || null,
    }

    if (!isSupabaseConfigured) {
      setPendingPayments((current) => [
        {
          id: buildId('PAY'),
          memberName: memberProfile.fullName,
          period: payload.period,
          amount: Number(payload.amount || 0),
          method: payload.method || 'Mobile Money',
          reference: record.reference,
          submittedAt: new Date().toLocaleDateString('fr-FR'),
          proofUrl,
          status: 'En attente',
          rawStatus: 'en_attente',
        },
        ...current,
      ])
      await refreshDashboard()
      return
    }

    const { error } = await supabase.from('cotisations').insert(record)
    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const addManualPayment = async (payload) => {
    const proofUrl = payload.proofFile ? await readFileAsDataUrl(payload.proofFile) : payload.proofUrl || ''
    const record = {
      user_id: payload.userId || profile.authUserId || session?.user?.id,
      member_name: payload.memberName || memberProfile.fullName,
      period: payload.period,
      type_id: payload.typeId || null,
      montant: Number(payload.amount || 0),
      payment_type: payload.paymentType || payload.method || 'Cotisation',
      method: payload.method || 'Administration',
      reference: payload.reference || buildId('MAN'),
      proof_url: proofUrl,
      statut_validation: paymentStatusToDb(payload.status || 'Payée'),
      date: payload.date || null,
      validated_by: profile.authUserId || session?.user?.id,
      validated_at: new Date().toISOString(),
    }

    if (!isSupabaseConfigured) {
      setRecentPayments((current) => [
        {
          id: buildId('PAY'),
          memberName: record.member_name,
          period: record.period,
          amount: Number(record.montant),
          method: record.method,
          operator: record.payment_type,
          reference: record.reference,
          paidAt: new Date().toLocaleDateString('fr-FR'),
          submittedAt: new Date().toLocaleDateString('fr-FR'),
          proofUrl,
          status: 'Payée',
          rawStatus: 'valide',
        },
        ...current,
      ])
      await refreshDashboard()
      return
    }

    const { error } = await supabase.from('cotisations').insert(record)
    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const validatePayment = async (paymentId, nextStatus) => {
    const dbStatus = paymentStatusToDb(nextStatus)

    if (!isSupabaseConfigured) {
      setPendingPayments((current) =>
        current.map((payment) => (payment.id === paymentId ? { ...payment, status: nextStatus, rawStatus: dbStatus } : payment)),
      )
      setRecentPayments((current) =>
        dbStatus === 'valide'
          ? [...current, ...pendingPayments.filter((payment) => payment.id === paymentId).map((payment) => ({ ...payment, status: 'Payée', rawStatus: 'valide' }))]
          : current,
      )
      await refreshDashboard()
      return
    }

    const targetPayment =
      pendingPayments.find((payment) => payment.id === paymentId) ||
      recentPayments.find((payment) => payment.id === paymentId)

    const updatePayload = {
      statut_validation: dbStatus,
      validated_by: dbStatus === 'valide' ? profile.authUserId || session?.user?.id : null,
      validated_at: dbStatus === 'valide' ? new Date().toISOString() : null,
    }

    const { error } = await supabase.from('cotisations').update(updatePayload).eq('id', paymentId)
    if (error) {
      throw error
    }

    if (targetPayment?.userId && dbStatus === 'valide') {
      await supabase
        .from('profiles')
        .update({
          contribution_status: 'À jour',
          outstanding_balance: '0 FCFA',
        })
        .eq('user_id', targetPayment.userId)
    }

    await refreshDashboard()
  }

  const submitSupportRequest = async (payload) => {
    const record = {
      user_id: profile.authUserId || session?.user?.id,
      requester: memberProfile.fullName,
      title: payload.title,
      motif: payload.notes || payload.motif || payload.title,
      category: payload.category,
      montant: Number(payload.amountRequested || payload.amount || 0),
      statut: 'en_attente',
      priority: payload.priority || 'Normale',
      current_step: 'Dossier reçu par le bureau',
      notes: payload.notes || '',
      summary: payload.notes || '',
      piece_jointe_url: payload.pieceJointeUrl || '',
    }

    if (!isSupabaseConfigured) {
      setSupportRequests((current) => [
        {
          id: buildId('SUP'),
          title: record.title,
          category: record.category,
          requester: record.requester,
          amountRequested: record.montant,
          submittedAt: new Date().toLocaleDateString('fr-FR'),
          status: 'En étude',
          rawStatus: 'en_attente',
          priority: record.priority,
          currentStep: record.current_step,
          notes: record.notes,
          summary: record.summary,
          pieceJointeUrl: record.piece_jointe_url,
        },
        ...current,
      ])
      await refreshDashboard()
      return
    }

    const { error } = await supabase.from('aides').insert(record)
    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const validateSupportRequest = async (requestId, nextStatus, comment = '') => {
    const dbStatus = supportStatusToDb(nextStatus)

    if (!isSupabaseConfigured) {
      setSupportRequests((current) =>
        current.map((request) =>
          request.id === requestId ? { ...request, status: nextStatus, rawStatus: dbStatus, commentaireAdmin: comment } : request,
        ),
      )
      await refreshDashboard()
      return
    }

    const { error } = await supabase
      .from('aides')
      .update({
        statut: dbStatus,
        commentaire_admin: comment || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', requestId)

    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const publishNews = async (payload) => {
    const imageUrl = payload.imageFile ? await readFileAsDataUrl(payload.imageFile) : payload.imageUrl || ''
    const article = {
      titre: payload.title,
      contenu: payload.content || payload.summary || '',
      category: payload.category,
      summary: payload.summary || payload.content || '',
      audience: payload.audience || 'Tous les adhérents',
      image_url: imageUrl,
      created_by: profile.authUserId || session?.user?.id,
    }

    if (!isSupabaseConfigured) {
      setNewsFeed((current) => [
        {
          id: buildId('NEWS'),
          title: payload.title,
          category: payload.category,
          publishedAt: new Date().toLocaleDateString('fr-FR'),
          excerpt: payload.summary,
          summary: payload.summary,
          audience: payload.audience,
          imageUrl,
        },
        ...current,
      ])
      await refreshDashboard()
      return
    }

    const { error } = await supabase.from('annonces').insert(article)
    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const deleteNews = async (newsId) => {
    if (!isSupabaseConfigured) {
      setNewsFeed((current) => current.filter((item) => item.id !== newsId))
      await refreshDashboard()
      return
    }

    const { error } = await supabase.from('annonces').delete().eq('id', newsId)
    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const addMember = async (payload) => {
    const nextPassword = payload.password || 'Mutuelle123!'

    if (!isSupabaseConfigured) {
      const member = {
        id: buildId('MEM'),
        fullName: payload.fullName,
        role: payload.role === 'admin' ? 'Administrateur' : 'Membre',
        userType: payload.role === 'admin' ? 'Administrateur' : 'Membre',
        community: payload.community,
        joinDate: new Date().toLocaleDateString('fr-FR'),
        phone: payload.phone,
        email: payload.email,
        neighborhood: payload.neighborhood,
        beneficiaryCount: Number(payload.beneficiaryCount || 0),
        monthlyContribution: Number(payload.monthlyContribution || 0),
        contributionStatus: payload.contributionStatus || 'À jour',
        nextDueDate: payload.nextDueDate || 'À définir',
        solidarityLevel: payload.solidarityLevel || '',
        avatarInitials: payload.avatarInitials || safeInitials(payload.fullName),
        memberNumber: payload.memberNumber || `MEM-${Date.now().toString(36)}`,
        outstandingBalance: payload.outstandingBalance || '0 FCFA',
        statut: payload.statut || 'actif',
      }

      setMemberDirectory((current) => [member, ...current])
      await refreshDashboard()
      return member
    }

    const { data: sessionData } = await supabase.auth.getSession()
    const adminSession = sessionData.session

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: payload.email,
      password: nextPassword,
      options: {
        data: {
          full_name: payload.fullName,
          phone: payload.phone || '',
          role: payload.role === 'admin' ? 'admin' : 'member',
        },
      },
    })

    if (signUpError) {
      throw signUpError
    }

    const newUserId = signUpData.user?.id || signUpData.session?.user?.id

    if (newUserId) {
      const profileUpdates = {
        full_name: payload.fullName,
        phone: payload.phone || '',
        role: payload.role === 'admin' ? 'admin' : 'member',
        email: payload.email,
        community: payload.community || 'Mutuelle Communautaire de Yopougon',
        neighborhood: payload.neighborhood || '',
        beneficiary_count: Number(payload.beneficiaryCount || 0),
        monthly_contribution: Number(payload.monthlyContribution || 0),
        contribution_status: payload.contributionStatus || 'À jour',
        next_due_date: payload.nextDueDate || null,
        solidarity_level: payload.solidarityLevel || '',
        outstanding_balance: payload.outstandingBalance || '0 FCFA',
        avatar_initials: payload.avatarInitials || safeInitials(payload.fullName),
        member_number: payload.memberNumber || `MEM-${String(newUserId).slice(0, 8)}`,
        statut: payload.statut || 'actif',
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .update(profileUpdates)
        .eq('user_id', newUserId)

      if (profileError) {
        throw profileError
      }
    }

    if (adminSession) {
      await supabase.auth.setSession({
        access_token: adminSession.access_token,
        refresh_token: adminSession.refresh_token,
      })
    }

    await refreshDashboard()
    return signUpData
  }

  const updateMemberStatus = async (memberId, nextStatus) => {
    if (!isSupabaseConfigured) {
      setMemberDirectory((current) =>
        current.map((member) => (member.id === memberId ? { ...member, statut: nextStatus } : member)),
      )
      await refreshDashboard()
      return
    }

    const targetMember = memberDirectory.find((member) => member.id === memberId || member.authUserId === memberId)
    const { error } = await supabase
      .from('profiles')
      .update({ statut: nextStatus })
      .eq('user_id', targetMember?.authUserId || memberId)

    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const deleteMember = async (memberId) => {
    if (!isSupabaseConfigured) {
      setMemberDirectory((current) => current.filter((member) => member.id !== memberId))
      await refreshDashboard()
      return
    }

    const targetMember = memberDirectory.find((member) => member.id === memberId || member.authUserId === memberId)
    const { error } = await supabase
      .from('profiles')
      .update({
        statut: 'inactif',
        contribution_status: 'Suspendu',
      })
      .eq('user_id', targetMember?.authUserId || memberId)

    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const updateProfile = async (payload) => {
    const authUserId = profile.authUserId || session?.user?.id

    if (!authUserId) {
      throw new Error('Impossible de mettre à jour le profil sans session active.')
    }

    if (!isSupabaseConfigured) {
      setMemberProfile((current) => ({ ...current, ...payload }))
      await refreshDashboard()
      return
    }

    const profileUpdates = {
      full_name: payload.fullName ?? payload.full_name ?? memberProfile.fullName,
      phone: payload.phone ?? memberProfile.phone,
      email: payload.email ?? memberProfile.email,
      neighborhood: payload.neighborhood ?? memberProfile.neighborhood,
      community: payload.community ?? memberProfile.community,
      monthly_contribution: Number(payload.monthlyContribution ?? memberProfile.monthlyContribution),
      contribution_status: payload.contributionStatus ?? memberProfile.contributionStatus,
      next_due_date: payload.nextDueDate || null,
      solidarity_level: payload.solidarityLevel ?? memberProfile.solidarityLevel,
      beneficiary_count: Number(payload.beneficiaryCount ?? memberProfile.beneficiaryCount),
      outstanding_balance: payload.outstandingBalance ?? memberProfile.outstandingBalance,
      avatar_initials: payload.avatarInitials || safeInitials(payload.fullName || memberProfile.fullName),
    }

    const { error } = await supabase.from('profiles').update(profileUpdates).eq('user_id', authUserId)
    if (error) {
      throw error
    }

    const authUpdate = {}
    if (payload.fullName || payload.phone) {
      authUpdate.data = {}
      if (payload.fullName) {
        authUpdate.data.full_name = payload.fullName
      }
      if (payload.phone) {
        authUpdate.data.phone = payload.phone
      }
    }

    if (Object.keys(authUpdate).length > 0) {
      await supabase.auth.updateUser(authUpdate)
    }

    await refreshDashboard()
  }

  const createReport = async (payload) => {
    const report = {
      title: payload.title,
      period: payload.period,
      summary: payload.summary,
      created_by: profile.authUserId || session?.user?.id,
    }

    if (!isSupabaseConfigured) {
      setReports((current) => [
        {
          id: buildId('RPT'),
          title: payload.title,
          period: payload.period,
          summary: payload.summary,
          createdAt: new Date().toLocaleDateString('fr-FR'),
        },
        ...current,
      ])
      await refreshDashboard()
      return
    }

    const { error } = await supabase.from('reports').insert(report)
    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const markNotificationRead = async (notificationId) => {
    if (!isSupabaseConfigured) {
      setNotifications((current) =>
        current.map((notification) => (notification.id === notificationId ? { ...notification, isRead: true } : notification)),
      )
      return
    }

    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId)
    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const markAllNotificationsRead = async () => {
    if (!isSupabaseConfigured) {
      setNotifications((current) => current.map((notification) => ({ ...notification, isRead: true })))
      return
    }

    const authUserId = profile.authUserId || session?.user?.id
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('user_id', authUserId)
    if (error) {
      throw error
    }

    await refreshDashboard()
  }

  const value = {
    addMember,
    addManualPayment,
    adminSummary,
    createReport,
    dashboardStats,
    dataError,
    deleteMember,
    deleteNews,
    isLoadingData,
    markAllNotificationsRead,
    markNotificationRead,
    memberDirectory,
    memberProfile,
    newsFeed,
    notifications,
    pendingPayments,
    paymentTypes,
    recentPayments,
    publishNews,
    reports,
    submitPayment,
    submitSupportRequest,
    supportRequests,
    upcomingEvents,
    updateMemberStatus,
    updateProfile,
    validatePayment,
    validateSupportRequest,
  }

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}
