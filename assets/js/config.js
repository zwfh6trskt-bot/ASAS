// Configuration — aucun secret ici. Les clés serveur (e-mail, service role) vivent uniquement côté backend.
export const CONFIG = {
  // 'auto'  : utilise l'API du serveur ASAS si elle répond sur /api/health (production), sinon le mode local.
  // 'local' : données dans le navigateur uniquement (prototype de démonstration hors serveur).
  backend: 'auto',
  supabase: { url: '', anonKey: '' }, // la clé « anon » est publique par conception ; la sécurité repose sur les règles RLS.
  demo: true,          // affiche les comptes de démonstration et l'étiquette « Démo »
  splashMs: 1900,      // durée du splash (≤ 10 s exigé)
  priceStaleDays: 30,  // au-delà, un rappel de confirmation de prix est envoyé au magasin
};
