<?php
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(db());
$isAdmin = ($user['role'] ?? 'member') === 'admin';

$profile = map_user($user);

$memberDirectory = $isAdmin
    ? array_map('map_user', db()->query('SELECT * FROM users ORDER BY full_name ASC')->fetchAll())
    : [$profile];

$paymentsSql = $isAdmin
    ? 'SELECT * FROM payments ORDER BY submitted_at DESC'
    : 'SELECT * FROM payments WHERE user_id = :user_id ORDER BY submitted_at DESC';
$paymentsStmt = db()->prepare($paymentsSql);
if (!$isAdmin) {
    $paymentsStmt->execute(['user_id' => (int) $user['id']]);
} else {
    $paymentsStmt->execute();
}
$payments = array_map('map_payment', $paymentsStmt->fetchAll());
$recentPayments = array_values(array_filter($payments, fn($item) => $item['status'] === 'Payée'));
$pendingPayments = array_values(array_filter($payments, fn($item) => $item['status'] !== 'Payée' && $item['status'] !== 'Rejeté'));

$requestsSql = $isAdmin
    ? 'SELECT * FROM support_requests ORDER BY submitted_at DESC'
    : 'SELECT * FROM support_requests WHERE user_id = :user_id ORDER BY submitted_at DESC';
$requestsStmt = db()->prepare($requestsSql);
if (!$isAdmin) {
    $requestsStmt->execute(['user_id' => (int) $user['id']]);
} else {
    $requestsStmt->execute();
}
$supportRequests = array_map('map_request', $requestsStmt->fetchAll());

$announcementsStmt = db()->query('SELECT * FROM announcements ORDER BY created_at DESC');
$newsFeed = array_map('map_announcement', $announcementsStmt->fetchAll());

$eventsStmt = db()->query('SELECT * FROM events ORDER BY start_at ASC');
$upcomingEvents = array_map('map_event', $eventsStmt->fetchAll());

$reportsStmt = $isAdmin
    ? db()->query('SELECT * FROM reports ORDER BY created_at DESC')
    : null;
$reports = $reportsStmt ? array_map('map_report', $reportsStmt->fetchAll()) : [];

if ($profile['role'] === 'admin') {
    $profile['outstandingBalance'] = '0 FCFA';
}

json_response([
    'profile' => $profile,
    'memberDirectory' => $memberDirectory,
    'recentPayments' => $recentPayments,
    'pendingPayments' => $pendingPayments,
    'supportRequests' => $supportRequests,
    'newsFeed' => $newsFeed,
    'upcomingEvents' => $upcomingEvents,
    'reports' => $reports,
    'dashboardStats' => dashboard_stats($profile, $memberDirectory, $pendingPayments, $supportRequests, $newsFeed),
    'adminSummary' => admin_summary($memberDirectory, $pendingPayments, $supportRequests, $newsFeed),
]);
