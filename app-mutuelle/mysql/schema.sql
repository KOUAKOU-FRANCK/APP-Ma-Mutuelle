CREATE DATABASE IF NOT EXISTS mutuelle_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mutuelle_db;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('member', 'admin') NOT NULL DEFAULT 'member',
  phone VARCHAR(40) DEFAULT NULL,
  community VARCHAR(190) DEFAULT 'Mutuelle Communautaire de Yopougon',
  neighborhood VARCHAR(190) DEFAULT NULL,
  beneficiary_count INT NOT NULL DEFAULT 0,
  monthly_contribution INT NOT NULL DEFAULT 5000,
  contribution_status VARCHAR(50) NOT NULL DEFAULT 'À jour',
  next_due_date DATE DEFAULT NULL,
  join_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  solidarity_level VARCHAR(255) DEFAULT NULL,
  avatar_initials VARCHAR(8) DEFAULT NULL,
  member_number VARCHAR(40) NOT NULL,
  outstanding_balance VARCHAR(60) NOT NULL DEFAULT '0 FCFA',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_users_email (email),
  UNIQUE KEY uniq_users_member_number (member_number)
);

CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  member_name VARCHAR(150) NOT NULL,
  period VARCHAR(80) NOT NULL,
  amount INT NOT NULL,
  method VARCHAR(80) NOT NULL,
  reference VARCHAR(120) DEFAULT NULL,
  proof_url TEXT DEFAULT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'En attente',
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  validated_by INT UNSIGNED DEFAULT NULL,
  validated_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_payments_user (user_id),
  KEY idx_payments_status (status),
  CONSTRAINT fk_payments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_payments_validator FOREIGN KEY (validated_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS support_requests (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  requester VARCHAR(150) NOT NULL,
  title VARCHAR(190) NOT NULL,
  category VARCHAR(80) NOT NULL,
  amount_requested INT NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'En étude',
  priority VARCHAR(30) NOT NULL DEFAULT 'Normale',
  current_step VARCHAR(255) DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  summary TEXT DEFAULT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_support_user (user_id),
  CONSTRAINT fk_support_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS announcements (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(190) NOT NULL,
  category VARCHAR(80) NOT NULL,
  summary TEXT NOT NULL,
  audience VARCHAR(190) NOT NULL DEFAULT 'Tous les adhérents',
  created_by INT UNSIGNED DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_announcements_created_by (created_by),
  CONSTRAINT fk_announcements_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS events (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(190) NOT NULL,
  date VARCHAR(80) DEFAULT NULL,
  time VARCHAR(20) DEFAULT NULL,
  location VARCHAR(190) DEFAULT NULL,
  description TEXT DEFAULT NULL,
  start_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by INT UNSIGNED DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_events_created_by (created_by),
  CONSTRAINT fk_events_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS reports (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(190) NOT NULL,
  period VARCHAR(80) NOT NULL,
  summary TEXT NOT NULL,
  created_by INT UNSIGNED DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_reports_created_by (created_by),
  CONSTRAINT fk_reports_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  message TEXT NOT NULL,
  reference VARCHAR(40) NOT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_contact_reference (reference)
);

INSERT IGNORE INTO users
  (id, full_name, email, password_hash, role, phone, community, neighborhood, beneficiary_count, monthly_contribution, contribution_status, next_due_date, join_date, solidarity_level, avatar_initials, member_number, outstanding_balance)
VALUES
  (1, 'Bamba Traoré', 'admin@mutuelle.local', '$2y$12$ikJHiioIWELktwyRkg.3QuL3eoSrmZHYfJ5szcZQKlKW1DDhXAIbi', 'admin', '+225 05 21 33 44 55', 'Mutuelle Communautaire de Yopougon', 'Yopougon Sideci', 3, 7000, 'À jour', '2026-05-05', '2022-01-04', 'Accès complet au bureau', 'BT', 'MEM-ADMIN01', '0 FCFA'),
  (2, 'Aminata Koné', 'member@mutuelle.local', '$2y$12$OBgXdpg/.gNpfiokTKVTIe6UbHPgBeif9arM0RKDIarx92FNPIsEi', 'member', '+225 07 12 34 56 78', 'Mutuelle Communautaire de Yopougon', 'Yopougon Siporex', 4, 5000, 'À jour', '2026-05-05', '2023-03-12', 'Éligible aux prestations de base et d’urgence', 'AK', 'MEM-USER01', '0 FCFA');

INSERT IGNORE INTO payments
  (id, user_id, member_name, period, amount, method, reference, proof_url, status, submitted_at, validated_by, validated_at)
VALUES
  (1, 2, 'Aminata Koné', 'Avril 2026', 5000, 'Mobile Money', 'OM-93827411', NULL, 'Payée', '2026-04-03 10:00:00', 1, '2026-04-03 10:10:00'),
  (2, 2, 'Aminata Koné', 'Mars 2026', 5000, 'Carte bancaire', 'CB-55281094', NULL, 'Payée', '2026-03-05 11:00:00', 1, '2026-03-05 11:12:00'),
  (3, 2, 'Aminata Koné', 'Mai 2026', 5000, 'Mobile Money', 'OM-20498412', NULL, 'En attente', '2026-04-16 08:30:00', NULL, NULL),
  (4, 1, 'Bamba Traoré', 'Mai 2026', 7000, 'Virement', 'VIR-77450211', NULL, 'En attente', '2026-04-15 08:30:00', NULL, NULL);

INSERT IGNORE INTO support_requests
  (id, user_id, requester, title, category, amount_requested, status, priority, current_step, notes, summary, submitted_at)
VALUES
  (1, 2, 'Aminata Koné', 'Appui médical pour hospitalisation', 'Santé', 75000, 'En étude', 'Élevée', 'Analyse du dossier médical', 'Les justificatifs ont été transmis au comité social.', 'Les justificatifs ont été transmis au comité social.', '2026-03-29 09:00:00'),
  (2, 2, 'Aminata Koné', 'Aide exceptionnelle pour frais scolaires', 'Éducation', 40000, 'Validée', 'Moyenne', 'Décaissement prévu le 20 avril', 'Validation approuvée lors de la réunion mensuelle.', 'Validation approuvée lors de la réunion mensuelle.', '2026-02-18 09:00:00'),
  (3, 2, 'Ménage Koné', 'Soutien alimentaire temporaire', 'Solidarité', 25000, 'Clôturée', 'Normale', 'Aide reçue', 'Distribution effectuée par le comité de quartier.', 'Distribution effectuée par le comité de quartier.', '2026-01-07 09:00:00');

INSERT IGNORE INTO announcements
  (id, title, category, summary, audience, created_by, created_at)
VALUES
  (1, 'Campagne de consultation gratuite le samedi 26 avril', 'Santé communautaire', 'La mutuelle organise une journée de dépistage et de consultation de base avec des partenaires médicaux locaux.', 'Tous les adhérents', 1, '2026-04-14 09:00:00'),
  (2, 'Nouveau canal de paiement via QR Code', 'Cotisations', 'Les membres peuvent désormais régler leurs cotisations en scannant un QR Code depuis leur application Mobile Money.', 'Adhérents à jour et nouveaux inscrits', 1, '2026-04-09 09:00:00'),
  (3, 'Assemblée mensuelle reportée au 30 avril', 'Vie associative', 'Le bureau informe que la réunion mensuelle est décalée afin de permettre la participation des délégués de zone.', 'Délégués et membres actifs', 1, '2026-04-05 09:00:00');

INSERT IGNORE INTO events
  (id, title, date, time, location, description, start_at, created_by)
VALUES
  (1, 'Assemblée générale de la mutuelle', '30 avril 2026', '17:00', 'Maison des associations, Yopougon', 'Présentation du bilan trimestriel, validation des aides et échanges avec les adhérents.', '2026-04-30 17:00:00', 1),
  (2, 'Journée santé mère-enfant', '26 avril 2026', '08:30', 'Centre de santé communautaire d’Andokoi', 'Consultations prénatales, conseils nutritionnels et orientation vers les structures partenaires.', '2026-04-26 08:30:00', 1),
  (3, 'Formation des relais communautaires', '11 mai 2026', '15:00', 'Salle polyvalente du quartier Maroc', 'Session pratique sur le suivi des cotisations, l’écoute sociale et l’accompagnement des familles vulnérables.', '2026-05-11 15:00:00', 1);

INSERT IGNORE INTO reports
  (id, title, period, summary, created_by, created_at)
VALUES
  (1, 'Rapport financier du mois', 'Avril 2026', 'Synthèse des cotisations, versements validés et aides distribuées au cours du mois.', 1, '2026-04-17 09:00:00');
