<?php
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(db());
require_admin($user);

$input = json_input();
$paymentId = (int) ($input['payment_id'] ?? 0);
$status = trim((string) ($input['status'] ?? ''));

if ($paymentId <= 0 || $status === '') {
    json_response(['message' => 'Payment id et statut requis'], 422);
}

if (!in_array($status, ['Payée', 'Rejeté', 'Validé'], true)) {
    json_response(['message' => 'Statut invalide'], 422);
}

$normalizedStatus = $status === 'Validé' ? 'Payée' : $status;

$update = db()->prepare(
    'UPDATE payments
     SET status = :status,
         validated_by = :validated_by,
         validated_at = NOW()
     WHERE id = :id'
);

$update->execute([
    'status' => $normalizedStatus,
    'validated_by' => (int) $user['id'],
    'id' => $paymentId,
]);

json_response(['success' => true]);
