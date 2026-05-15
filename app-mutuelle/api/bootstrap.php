<?php
declare(strict_types=1);

session_start();

$allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
}

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

const MYSQL_HOST = '127.0.0.1';
const MYSQL_DB = 'mutuelle_db';
const MYSQL_USER = 'root';
const MYSQL_PASSWORD = '';

function db(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = 'mysql:host=' . MYSQL_HOST . ';dbname=' . MYSQL_DB . ';charset=utf8mb4';
    $pdo = new PDO($dsn, MYSQL_USER, MYSQL_PASSWORD, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}

function json_response(array $payload, int $statusCode = 200): void
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function json_input(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function upload_dir(): string
{
    $dir = __DIR__ . '/uploads';
    if (!is_dir($dir)) {
        mkdir($dir, 0777, true);
    }

    return $dir;
}

function store_upload(array $file): ?string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        return null;
    }

    $originalName = (string) ($file['name'] ?? 'file');
    $extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
    $allowedExtensions = ['jpg', 'jpeg', 'png', 'pdf', 'webp'];

    if ($extension !== '' && !in_array($extension, $allowedExtensions, true)) {
        json_response(['message' => 'Format de fichier non autorisé'], 422);
    }

    $safeExtension = $extension !== '' ? '.' . $extension : '';
    $fileName = uniqid('proof_', true) . $safeExtension;
    $targetPath = upload_dir() . DIRECTORY_SEPARATOR . $fileName;

    if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
        json_response(['message' => 'Impossible d’enregistrer le fichier'], 500);
    }

    return 'api/uploads/' . $fileName;
}

function require_auth(PDO $pdo): array
{
    $userId = $_SESSION['user_id'] ?? null;
    if (!$userId) {
        json_response(['message' => 'Non authentifié'], 401);
    }

    $stmt = $pdo->prepare('SELECT * FROM users WHERE id = :id LIMIT 1');
    $stmt->execute(['id' => $userId]);
    $user = $stmt->fetch();

    if (!$user) {
        json_response(['message' => 'Session invalide'], 401);
    }

    return $user;
}

function require_admin(array $user): void
{
    if (($user['role'] ?? 'member') !== 'admin') {
        json_response(['message' => 'Accès réservé à l\'administrateur'], 403);
    }
}

function map_user(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'authUserId' => (string) $row['id'],
        'fullName' => $row['full_name'],
        'role' => $row['role'],
        'userType' => $row['role'] === 'admin' ? 'Administrateur' : 'Membre',
        'email' => $row['email'],
        'phone' => $row['phone'] ?? '',
        'community' => $row['community'] ?? 'Mutuelle Communautaire',
        'neighborhood' => $row['neighborhood'] ?? '',
        'beneficiaryCount' => (int) ($row['beneficiary_count'] ?? 0),
        'monthlyContribution' => (int) ($row['monthly_contribution'] ?? 0),
        'contributionStatus' => $row['contribution_status'] ?? 'À jour',
        'nextDueDate' => $row['next_due_date'] ?? '',
        'joinDate' => $row['join_date'] ?? '',
        'solidarityLevel' => $row['solidarity_level'] ?? '',
        'avatarInitials' => $row['avatar_initials'] ?? '',
        'memberNumber' => $row['member_number'] ?? '',
        'outstandingBalance' => $row['outstanding_balance'] ?? '0 FCFA',
    ];
}

function map_payment(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'memberName' => $row['member_name'],
        'month' => $row['period'],
        'period' => $row['period'],
        'amount' => (int) $row['amount'],
        'method' => $row['method'],
        'operator' => $row['operator'] ?? $row['reference'] ?? '',
        'paidAt' => $row['validated_at'] ?? $row['submitted_at'],
        'submittedAt' => $row['submitted_at'],
        'reference' => $row['reference'] ?? '',
        'status' => $row['status'],
        'proofUrl' => $row['proof_url'] ?? '',
    ];
}

function map_request(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'title' => $row['title'],
        'category' => $row['category'],
        'requester' => $row['requester'],
        'amountRequested' => (int) $row['amount_requested'],
        'submittedAt' => $row['submitted_at'],
        'status' => $row['status'],
        'priority' => $row['priority'],
        'currentStep' => $row['current_step'] ?? '',
        'notes' => $row['notes'] ?? '',
        'summary' => $row['summary'] ?? '',
    ];
}

function map_announcement(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'title' => $row['title'],
        'category' => $row['category'],
        'publishedAt' => $row['created_at'],
        'summary' => $row['summary'],
        'excerpt' => $row['summary'],
        'audience' => $row['audience'],
    ];
}

function map_event(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'title' => $row['title'],
        'date' => $row['date'] ?? '',
        'time' => $row['time'] ?? '',
        'location' => $row['location'] ?? '',
        'description' => $row['description'] ?? '',
    ];
}

function map_report(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'title' => $row['title'],
        'period' => $row['period'],
        'summary' => $row['summary'],
        'createdAt' => $row['created_at'],
    ];
}

function dashboard_stats(array $profile, array $memberDirectory, array $pendingPayments, array $supportRequests, array $newsFeed): array
{
    if (($profile['role'] ?? 'member') === 'admin') {
        return [
            ['label' => 'Membres inscrits', 'value' => (string) count($memberDirectory), 'detail' => 'Profils enregistrés dans la base'],
            ['label' => 'Paiements en attente', 'value' => (string) count($pendingPayments), 'detail' => 'À valider ou à rejeter'],
            ['label' => 'Demandes entraide', 'value' => (string) count($supportRequests), 'detail' => 'Dossiers ouverts ou suivis'],
            ['label' => 'Annonces publiées', 'value' => (string) count($newsFeed), 'detail' => 'Communication du bureau'],
        ];
    }

    return [
        ['label' => 'Cotisation mensuelle', 'value' => number_format((int) ($profile['monthlyContribution'] ?? 0), 0, ',', ' ') . ' FCFA', 'detail' => 'Prochaine échéance ' . ($profile['nextDueDate'] ?: 'à définir')],
        ['label' => 'Fonds solidaire', 'value' => '128 500 FCFA', 'detail' => 'Part mobilisable pour les aides urgentes'],
        ['label' => 'Demandes en cours', 'value' => (string) count(array_filter($supportRequests, fn($r) => ($r['status'] ?? '') !== 'Clôturée')), 'detail' => 'Suivi des dossiers'],
        ['label' => 'Taux de participation', 'value' => '92 %', 'detail' => 'Présence aux réunions communautaires'],
    ];
}

function admin_summary(array $memberDirectory, array $pendingPayments, array $supportRequests, array $newsFeed): array
{
    return [
        ['label' => 'Membres inscrits', 'value' => (string) count($memberDirectory), 'caption' => 'Comptes enregistrés'],
        ['label' => 'Paiements en attente', 'value' => (string) count($pendingPayments), 'caption' => 'Demandes à traiter'],
        ['label' => 'Demandes entraide', 'value' => (string) count($supportRequests), 'caption' => 'Dossiers ouverts'],
        ['label' => 'Annonces publiées', 'value' => (string) count($newsFeed), 'caption' => 'Communications du bureau'],
    ];
}
