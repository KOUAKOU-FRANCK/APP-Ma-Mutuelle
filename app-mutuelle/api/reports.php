<?php
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(db());
$isAdmin = ($user['role'] ?? 'member') === 'admin';
$input = json_input();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $sql = $isAdmin
        ? 'SELECT * FROM reports ORDER BY created_at DESC'
        : 'SELECT * FROM reports WHERE created_by = :created_by ORDER BY created_at DESC';
    $stmt = db()->prepare($sql);
    if ($isAdmin) {
        $stmt->execute();
    } else {
        $stmt->execute(['created_by' => (int) $user['id']]);
    }
    json_response(['data' => array_map('map_report', $stmt->fetchAll())]);
}

require_admin($user);

$title = trim((string) ($input['title'] ?? ''));
$period = trim((string) ($input['period'] ?? ''));
$summary = trim((string) ($input['summary'] ?? ''));

if ($title === '' || $period === '' || $summary === '') {
    json_response(['message' => 'Titre, période et résumé requis'], 422);
}

$insert = db()->prepare(
    'INSERT INTO reports (title, period, summary, created_by, created_at)
     VALUES (:title, :period, :summary, :created_by, NOW())'
);

$insert->execute([
    'title' => $title,
    'period' => $period,
    'summary' => $summary,
    'created_by' => (int) $user['id'],
]);

$reportId = (int) db()->lastInsertId();
$stmt = db()->prepare('SELECT * FROM reports WHERE id = :id LIMIT 1');
$stmt->execute(['id' => $reportId]);

json_response(['data' => map_report($stmt->fetch())]);
