<?php
require_once __DIR__ . '/../bootstrap.php';

$input = json_input();
$email = strtolower(trim((string) ($input['email'] ?? '')));
$password = (string) ($input['password'] ?? '');
$fullName = trim((string) ($input['full_name'] ?? ''));
$role = 'member';

if ($email === '' || $password === '' || $fullName === '') {
    json_response(['message' => 'Nom, email et mot de passe requis'], 422);
}

$stmt = db()->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
$stmt->execute(['email' => $email]);
if ($stmt->fetch()) {
    json_response(['message' => 'Cet email est déjà utilisé'], 409);
}

$avatarInitials = strtoupper(substr($fullName, 0, 2));
$memberNumber = 'MEM-' . substr(bin2hex(random_bytes(4)), 0, 8);

$insert = db()->prepare(
    'INSERT INTO users
    (full_name, email, password_hash, role, avatar_initials, member_number)
    VALUES
    (:full_name, :email, :password_hash, :role, :avatar_initials, :member_number)'
);

$insert->execute([
    'full_name' => $fullName,
    'email' => $email,
    'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    'role' => $role,
    'avatar_initials' => $avatarInitials,
    'member_number' => $memberNumber,
]);

$userId = (int) db()->lastInsertId();
$stmt = db()->prepare('SELECT * FROM users WHERE id = :id LIMIT 1');
$stmt->execute(['id' => $userId]);
$user = $stmt->fetch();

$_SESSION['user_id'] = $userId;

json_response([
    'user' => [
        'id' => $userId,
        'email' => $user['email'],
        'user_metadata' => [
            'full_name' => $user['full_name'],
            'role' => $user['role'],
        ],
    ],
    'profile' => map_user($user),
]);
