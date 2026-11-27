# ASAS · أساس — plateforme V1

Plateforme algérienne de la construction, de la rénovation, de la décoration et de la promotion immobilière.
Direction artistique : YEEZY minimalism × Apple iOS 26 Liquid Glass. Mobile-first, FR / AR (RTL réel) / EN.

## Lancer en local
Avec la base de données (mode complet) :
```
npm install
DATABASE_URL="postgresql://…neon.tech/asas?sslmode=require" npm start     # http://localhost:8080
```
Sans serveur (prototype, données dans le navigateur) : `python3 -m http.server 8080`. Le site détecte seul l'absence d'API.
Comptes de démonstration (mot de passe `demo1234`) : `client@demo.asas`, `pro@demo.asas` (Business approuvé),
`attente@demo.asas` (Business en attente). En production, le compte `admin@demo.asas` est verrouillé :
créez votre compte sur le site puis promouvez-le avec `DATABASE_URL=… node server/tools/make-admin.mjs votre@email`.

## Mise en ligne (Render, gratuit, Francfort)
1. render.com → New + → **Blueprint** → choisir ce dépôt (le fichier `render.yaml` configure tout).
2. Coller `DATABASE_URL` (console Neon → projet « asas » → Connect → chaîne de connexion).
3. Le site et l'API sont servis à la même adresse (ex. https://asas.onrender.com). Domaine `asas.dz` : Settings → Custom Domains.
Note : l'offre gratuite de Render met le service en veille après 15 min d'inactivité (premier chargement ≈ 30 s).

## Supprimer le contenu de démonstration
```sql
delete from businesses where is_demo; delete from profiles where is_demo;  -- cascade sur produits, promotions, publications, projets
delete from auth.users u where not exists (select 1 from profiles p where p.id = u.id);
```

## Architecture
```
index.html                 coque : splash, header, vue, barre flottante
assets/css/                base (tokens, Liquid Glass, coque) · components · pages
assets/img/                visuels issus des maquettes approuvées (logo détouré, hero, cartes, 9 styles)
assets/js/
  app.js                   démarrage, routes (chargement paresseux), interactions globales
  config.js                backend 'local' | 'supabase', mode démo — aucun secret
  core/                    dom (échappement, délégation), i18n L()/tx(), format DA/centimes, router (#hash), état
  data/
    api.js                 SEUL point d'accès aux données + règles de permission (miroir des RLS)
    store.js               adaptateur local (navigateur) · adapters/supabase.js : adaptateur production
    seed.js                contenu de démonstration (fictif, demo:true, étiquette « Démo »)
    content.js             contenus éditoriaux trilingues (12 chapitres, 5 formules, pièces, 9 styles…)
    geo.js                 69 wilayas (JO n°25/2026) + zones géolocalisées pour « zones proches »
    search.js              recherche universelle par besoin (plombier, applique murale, F3 Kouba…)
  ui/                      icônes, illustrations SVG originales (façades, produits, plans), composants, coque
  pages/                   une page par domaine fonctionnel
server/                       API Node (index.mjs : HTTP + site statique, routes.mjs, auth.mjs : scrypt + sessions, db.mjs : RLS par requête)
  tools/seed-demo.mjs         génère 005_demo_seed.sql depuis assets/js/data/seed.js · tools/make-admin.mjs
backend/db/                   ← base de production actuelle : Neon (PostgreSQL 17, Francfort), projet « asas »
  000_platform.sql            schéma auth portable (auth.users, auth.uid()) + rôle applicatif asas_app
  001_schema.sql · 002_security.sql · 003_reference.sql · 004_api.sql · 005_demo_seed.sql   (tous appliqués sur Neon)
backend/supabase/             ← variante Supabase, conservée pour mémoire
  migrations/001_schema.sql   tables, contraintes (prix NULL = « sur demande », inventaire cohérent…)
  migrations/002_security.sql RLS complètes, RPC décision admin / confirmation collaboration, notifications
  functions/send-email/       envoi e-mail côté serveur (secrets uniquement côté Edge Function)
```
La future application mobile peut réutiliser `data/api.js`, `content.js`, `geo.js` et `search.js` tels quels
(ou être une coque Capacitor de ce site).

## Base de données (Neon)
Base PostgreSQL « asas » sur Neon, déjà créée : 24 tables, 42 règles RLS, 50 zones géolocalisées, adresses e-mail par défaut.
La chaîne de connexion est un secret : elle se récupère dans la console Neon (bouton Connect) et va dans `.env`, jamais dans Git.
Sécurité : l'API se connecte, puis pour chaque requête `SET LOCAL ROLE asas_app` et `set_config('app.user_id', <id>, true)` ;
les règles RLS appliquent alors les permissions par rôle et par projet.

## Fonctionnement client ↔ serveur
Au chargement, le site appelle `/api/snapshot` : la base renvoie, sous RLS, tout ce que l'utilisateur a le droit de voir.
Les pages lisent ce cache ; chaque action est appliquée immédiatement à l'écran puis envoyée à l'API dans une file ordonnée
(en cas de refus, le cache est rechargé). Un rafraîchissement toutes les 25 s fait apparaître messages et notifications.
Sécurité : cookie de session HttpOnly/SameSite, en-tête anti-CSRF `X-ASAS`, limitation de débit, CSP stricte, mots de passe scrypt,
RLS PostgreSQL sur chaque requête (rôle `asas_app` + `app.user_id`).

## Étapes restantes
1. Déployer sur Render (ci-dessus) et créer le compte administrateur réel.
2. Stockage des fichiers : en V1 ils sont en base (8 Mo max) ; passer à un stockage objet (Cloudflare R2) quand le volume augmente.
3. Envoi réel des e-mails : brancher un fournisseur (Resend, Brevo…) sur la file `email_outbox` (statut `queued`).
4. Edge Function `send-email` + secrets `RESEND_API_KEY`, `MAIL_FROM` ; vérifier le domaine `asas.dz` (SPF/DKIM).
   Tant que les adresses asas.dz ne sont pas actives, l'admin peut pointer les trois rôles vers une boîte temporaire.
5. Remplacer le contenu de démonstration par des données vérifiées (`config.demo = false`, vider `seed.js`).
6. Faire valider juridiquement les 12 chapitres (loi 90-29, DE 15-19 modifié par DE 20-342) avant lancement.
7. Auto-héberger les polices (Manrope, IBM Plex Sans Arabic) et ajouter les mentions légales / CGU.

## Règles de données respectées
Aucun prix, surface, avancement, date de livraison, avis ou nombre de collaborations n'est inventé :
une valeur absente s'affiche « Information non communiquée » ou « Prix sur demande ».
Les illustrations de biens sont toujours marquées « Illustration » / « Visualisation ».

## Hors V1 (architecture prête, non développé)
Visualisation IA de pièces, visites 3D/360°, Reels/stories, messages vocaux, comparateur fournisseurs,
prix dynamiques et estimateurs de budget.
