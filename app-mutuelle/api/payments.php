<?php
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(db());
$isMultipart = str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data');
$input = $isMultipart ? $_POST : json_input();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $isAdmin = ($user['role'] ?? 'member') === 'admin';
    $sql = $isAdmin
        ? 'SELECT * FROM payments ORDER BY submitted_at DESC'
        : 'SELECT * FROM payments WHERE user_id = :user_id ORDER BY submitted_at DESC';
    $stmt = db()->prepare($sql);
    if (!$isAdmin) {
        $stmt->execute(['user_id' => (int) $user['id']]);
    } else {
        $stmt->execute();
    }
    json_response(['data' => array_map('map_payment', $stmt->fetchAll())]);
}

$period = trim((string) ($input['period'] ?? ''));
$amount = (int) ($input['amount'] ?? 0);
$method = trim((string) ($input['method'] ?? ''));
$reference = trim((string) ($input['reference'] ?? ''));
$proofUrl = trim((string) ($input['proof_url'] ?? ''));

if (!empty($_FILES['proof_file']['name'])) {
    $storedProof = store_upload($_FILES['proof_file']);
    if ($storedProof) {
        $proofUrl = $storedProof;
    }
}

if ($period === '' || $amount <= 0 || $method === '') {
    json_response(['message' => 'Période, montant et mode de paiement requis'], 422);
}

$insert = db()->prepare(
    'INSERT INTO payments
    (user_id, member_name, period, amount, method, reference, proof_url, status, submitted_at)
    VALUES
    (:user_id, :member_name, :period, :amount, :method, :reference, :proof_url, :status, NOW())'
);

$insert->execute([
    'user_id' => (int) $user['id'],
    'member_name' => $user['full_name'],
    'period' => $period,
    'amount' => $amount,
    'method' => $method,
    'reference' => $reference,
    'proof_url' => $proofUrl,
    'status' => 'En attente',
]);

$paymentId = (int) db()->lastInsertId();
$stmt = db()->prepare('SELECT * FROM payments WHERE id = :id LIMIT 1');
$stmt->execute(['id' => $paymentId]);

json_response([
    'data' => map_payment($stmt->fetch()),
]);
