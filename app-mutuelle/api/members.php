<?php
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(db());
require_admin($user);

$input = json_input();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = db()->query('SELECT * FROM users ORDER BY full_name ASC');
    json_response(['data' => array_map('map_user', $stmt->fetchAll())]);
}

$fullName = trim((string) ($input['full_name'] ?? ''));
$email = strtolower(trim((string) ($input['email'] ?? '')));
$role = trim((string) ($input['role'] ?? 'member'));

if ($fullName === '' || $email === '') {
    json_response(['message' => 'Nom et email requis'], 422);
}

$passwordHash = password_hash((string) ($input['password'] ?? 'Mutuelle123!'), PASSWORD_DEFAULT);
$avatarInitials = trim((string) ($input['avatar_initials'] ?? strtoupper(substr($fullName, 0, 2))));
$memberNumber = trim((string) ($input['member_number'] ?? ('MEM-' . substr(bin2hex(random_bytes(4)), 0, 8))));

$stmt = db()->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
$stmt->execute(['email' => $email]);
if ($stmt->fetch()) {
    json_response(['message' => 'Cet email existe déjà'], 409);
}

$insert = db()->prepare(
    'INSERT INTO users
    (full_name, email, password_hash, role, phone, community, neighborhood, beneficiary_count, monthly_contribution,
     contribution_status, next_due_date, join_date, solidarity_level, avatar_initials, member_number, outstanding_balance, created_at, updated_at)
    VALUES
    (:full_name, :email, :password_hash, :role, :phone, :community, :neighborhood, :beneficiary_count, :monthly_contribution,
     :contribution_status, :next_due_date, CURDATE(), :solidarity_level, :avatar_initials, :member_number, :outstanding_balance, NOW(), NOW())'
);

$insert->execute([
    'full_name' => $fullName,
    'email' => $email,
    'password_hash' => $passwordHash,
    'role' => in_array($role, ['admin', 'member'], true) ? $role : 'member',
    'phone' => (string) ($input['phone'] ?? ''),
    'community' => (string) ($input['community'] ?? 'Mutuelle Communautaire de Yopougon'),
    'neighborhood' => (string) ($input['neighborhood'] ?? ''),
    'beneficiary_count' => (int) ($input['beneficiary_count'] ?? 0),
    'monthly_contribution' => (int) ($input['monthly_contribution'] ?? 0),
    'contribution_status' => (string) ($input['contribution_status'] ?? 'À jour'),
    'next_due_date' => $input['next_due_date'] ?: null,
    'solidarity_level' => (string) ($input['solidarity_level'] ?? ''),
    'avatar_initials' => $avatarInitials,
    'member_number' => $memberNumber,
    'outstanding_balance' => (string) ($input['outstanding_balance'] ?? '0 FCFA'),
]);

$userId = (int) db()->lastInsertId();
$stmt = db()->prepare('SELECT * FROM users WHERE id = :id LIMIT 1');
$stmt->execute(['id' => $userId]);

json_response(['data' => map_user($stmt->fetch())]);
