<?php
require_once __DIR__ . '/../bootstrap.php';

if (!isset($_SESSION['user_id'])) {
    json_response(['authenticated' => false]);
}

$stmt = db()->prepare('SELECT * FROM users WHERE id = :id LIMIT 1');
$stmt->execute(['id' => (int) $_SESSION['user_id']]);
$user = $stmt->fetch();

if (!$user) {
    json_response(['authenticated' => false]);
}

json_response([
    'authenticated' => true,
    'user' => [
        'id' => (int) $user['id'],
        'email' => $user['email'],
        'user_metadata' => [
            'full_name' => $user['full_name'],
            'role' => $user['role'],
        ],
    ],
    'profile' => map_user($user),
]);
