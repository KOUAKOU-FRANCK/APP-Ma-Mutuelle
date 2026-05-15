<?php
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(db());
$input = json_input();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $isAdmin = ($user['role'] ?? 'member') === 'admin';
    $sql = $isAdmin
        ? 'SELECT * FROM support_requests ORDER BY submitted_at DESC'
        : 'SELECT * FROM support_requests WHERE user_id = :user_id ORDER BY submitted_at DESC';
    $stmt = db()->prepare($sql);
    if (!$isAdmin) {
        $stmt->execute(['user_id' => (int) $user['id']]);
    } else {
        $stmt->execute();
    }
    json_response(['data' => array_map('map_request', $stmt->fetchAll())]);
}

$title = trim((string) ($input['title'] ?? ''));
$category = trim((string) ($input['category'] ?? ''));
$amountRequested = (int) ($input['amount_requested'] ?? 0);
$priority = trim((string) ($input['priority'] ?? 'Normale'));
$notes = trim((string) ($input['notes'] ?? ''));
$summary = trim((string) ($input['summary'] ?? $notes));

if ($title === '' || $category === '') {
    json_response(['message' => 'Titre et catégorie requis'], 422);
}

$insert = db()->prepare(
    'INSERT INTO support_requests
    (user_id, requester, title, category, amount_requested, status, priority, current_step, notes, summary, submitted_at, updated_at)
    VALUES
    (:user_id, :requester, :title, :category, :amount_requested, :status, :priority, :current_step, :notes, :summary, NOW(), NOW())'
);

$insert->execute([
    'user_id' => (int) $user['id'],
    'requester' => $user['full_name'],
    'title' => $title,
    'category' => $category,
    'amount_requested' => $amountRequested,
    'status' => 'En étude',
    'priority' => $priority,
    'current_step' => 'Dossier reçu par le bureau',
    'notes' => $notes,
    'summary' => $summary,
]);

$requestId = (int) db()->lastInsertId();
$stmt = db()->prepare('SELECT * FROM support_requests WHERE id = :id LIMIT 1');
$stmt->execute(['id' => $requestId]);

json_response(['data' => map_request($stmt->fetch())]);
