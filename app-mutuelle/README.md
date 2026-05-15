# App Mutuelle

Application React/Vite pour une mutuelle communautaire connectée à Supabase.

Fonctions principales:

- connexion et inscription avec `auth.users`
- profils membre et administrateur
- cotisations avec preuve jointe
- demandes d’aide
- annonces et événements
- notifications
- rapports financiers

## Lancer le projet

### Mode développement

```powershell
cd C:\xampp\htdocs\Mutuelle\app-mutuelle
npm install
npm run dev -- --host 0.0.0.0
```

Ouvre ensuite:

- `http://localhost:5173/`

### Mode production locale

```powershell
cd C:\xampp\htdocs\Mutuelle\app-mutuelle
npm run build
npm run preview
```

## Configuration Supabase

Crée un fichier `.env` à la racine du projet avec:

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxxxx
```

Ensuite, colle le contenu de [supabase/schema.sql](./supabase/schema.sql) dans l’éditeur SQL Supabase puis exécute-le.

Le schéma crée notamment:

- `profiles`
- `types_cotisation`
- `cotisations`
- `aides`
- `annonces`
- `events`
- `reports`
- `notifications`
- `contact_messages`

## Comptes de test

Si tu laisses les données de démo, tu peux tester avec:

- Admin: `admin@demo.local`
- Membre: `member@demo.local`

Le mot de passe dépend du mode de démo utilisé par l’interface.

## Pages importantes

- connexion: [src/pages/LoginPage.jsx](./src/pages/LoginPage.jsx)
- tableau de bord membre: [src/pages/MemberDashboard.jsx](./src/pages/MemberDashboard.jsx)
- cotisations: [src/pages/PaymentsPage.jsx](./src/pages/PaymentsPage.jsx)
- entraide: [src/pages/SupportPage.jsx](./src/pages/SupportPage.jsx)
- actualités: [src/pages/NewsPage.jsx](./src/pages/NewsPage.jsx)
- bureau admin: [src/pages/AdminPage.jsx](./src/pages/AdminPage.jsx)
- rapports: [src/pages/FinancialReportsPage.jsx](./src/pages/FinancialReportsPage.jsx)

## Branches de données

- auth: [src/context/AuthProvider.jsx](./src/context/AuthProvider.jsx)
- data: [src/context/AppDataContext.jsx](./src/context/AppDataContext.jsx)
- client Supabase: [src/lib/supabase.js](./src/lib/supabase.js)

## Notes

- L’application garde un mode démo si Supabase n’est pas configuré.
- Les fichiers de preuve et les images sont stockés en base pour l’instant sous forme de `data URL`.
- Pour une vraie production, il sera préférable de brancher Supabase Storage pour les pièces jointes volumineuses.
