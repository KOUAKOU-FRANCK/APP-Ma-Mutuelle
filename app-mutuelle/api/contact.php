<?php
require_once __DIR__ . '/bootstrap.php';

$input = json_input();
$name = trim((string)($input['name'] ?? ''));
$email = trim((string)($input['email'] ?? ''));
$message = trim((string)($input['message'] ?? ''));
$reference = trim((string)($input['reference'] ?? ''));

if ($name === '' || $email === '' || $message === '' || $reference === '') {
    json_response(['message' => 'Tous les champs sont requis'], 422);
}

$stmt = db()->prepare('INSERT INTO contact_messages (name, email, message, reference, submitted_at) VALUES (:name, :email, :message, :reference, NOW())');
$stmt->execute([
    'name' => $name,
    'email' => $email,
    'message' => $message,
    'reference' => $reference,
]);

json_response(['message' => 'Message envoyé', 'reference' => $reference]);
