// Promeut un compte existant en administrateur : DATABASE_URL=... node server/tools/make-admin.mjs email@exemple.dz
import { asSystem } from '../db.mjs';
const email = (process.argv[2] || '').toLowerCase();
if (!email) { console.error('Usage : node server/tools/make-admin.mjs <email>'); process.exit(1); }
const r = await asSystem((q) => q("update profiles set role = 'admin' where lower(email) = $1 returning id, name", [email]));
console.log(r.length ? `Administrateur : ${r[0].name}` : 'Aucun compte avec cet e-mail : inscrivez-vous d’abord sur le site.');
process.exit(0);
