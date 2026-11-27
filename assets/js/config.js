// Configuration — aucun secret ici. Les clés serveur (e-mail, service role) vivent uniquement côté backend.
export const CONFIG = {
  // 'local' : données dans le navigateur (prototype de démonstration).
  // 'supabase' : base PostgreSQL + Auth + Edge Functions (voir /backend). Basculer sans toucher aux pages.
  backend: 'local',
  supabase: { url: '', anonKey: '' }, // la clé « anon » est publique par conception ; la sécurité repose sur les règles RLS.
  demo: true,          // affiche les comptes de démonstration et l'étiquette « Démo »
  splashMs: 1900,      // durée du splash (≤ 10 s exigé)
  priceStaleDays: 30,  // au-delà, un rappel de confirmation de prix est envoyé au magasin
};
