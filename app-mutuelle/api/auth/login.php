<?php
require_once __DIR__ . '/../bootstrap.php';

$input = json_input();
$identifier = strtolower(trim((string) ($input['identifier'] ?? $input['email'] ?? '')));
$password = (string) ($input['password'] ?? '');

if ($identifier === '' || $password === '') {
    json_response(['message' => 'Email/téléphone et mot de passe requis'], 422);
}

$stmt = db()->prepare('SELECT * FROM users WHERE LOWER(email) = :identifier OR phone = :identifier LIMIT 1');
$stmt->execute(['identifier' => $identifier]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    json_response(['message' => 'Identifiants invalides'], 401);
}

$_SESSION['user_id'] = (int) $user['id'];

json_response([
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
