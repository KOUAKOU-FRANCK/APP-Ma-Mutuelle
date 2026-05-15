<?php
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(db());
$input = json_input();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = db()->query('SELECT * FROM announcements ORDER BY created_at DESC');
    json_response(['data' => array_map('map_announcement', $stmt->fetchAll())]);
}

require_admin($user);

$title = trim((string) ($input['title'] ?? ''));
$category = trim((string) ($input['category'] ?? ''));
$summary = trim((string) ($input['summary'] ?? ''));
$audience = trim((string) ($input['audience'] ?? 'Tous les adhérents'));

if ($title === '' || $category === '' || $summary === '') {
    json_response(['message' => 'Titre, catégorie et résumé requis'], 422);
}

$insert = db()->prepare(
    'INSERT INTO announcements
    (title, category, summary, audience, created_by, created_at)
    VALUES
    (:title, :category, :summary, :audience, :created_by, NOW())'
);

$insert->execute([
    'title' => $title,
    'category' => $category,
    'summary' => $summary,
    'audience' => $audience,
    'created_by' => (int) $user['id'],
]);

$announcementId = (int) db()->lastInsertId();
$stmt = db()->prepare('SELECT * FROM announcements WHERE id = :id LIMIT 1');
$stmt->execute(['id' => $announcementId]);

json_response(['data' => map_announcement($stmt->fetch())]);
