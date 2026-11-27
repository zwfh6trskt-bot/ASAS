// Connexion & inscription : deux choix simples, Client ou Business (§5.3).
import { $, esc, on } from '../core/dom.js';
import { L } from '../core/i18n.js';
import { go } from '../core/router.js';
import { CONFIG } from '../config.js';
import * as api from '../data/api.js';
import { DEMO_PASSWORD } from '../data/seed.js';
import { icon } from '../ui/icons.js';
import { pageHead } from '../ui/components.js';
import { showErrors, afterAuth, toast } from '../ui/shell.js';

export const meta = (r) => ({ title: r.raw === 'connexion' ? L('Connexion', 'Sign in', 'تسجيل الدخول') : L('Inscription', 'Sign up', 'إنشاء حساب') });
let role = null;

const field = (name, label, type = 'text', extra = '') => `<div class="field"><label for="a-${name}">${label}</label><input class="input" id="a-${name}" name="${name}" type="${type}" ${extra}></div>`;

export async function render(view, r) {
  if (api.currentUser()) { go('profil', { replace: true }); return; }
  if (r.raw === 'connexion') return loginView(view);
  return signupView(view);
}

function loginView(view) {
  const demos = [['client@demo.asas', L('Client', 'Client', 'زبون')], ['pro@demo.asas', L('Business approuvé', 'Approved business', 'أعمال معتمد')], ['attente@demo.asas', L('Business en attente', 'Pending business', 'أعمال قيد الانتظار')], ['admin@demo.asas', L('Administrateur', 'Administrator', 'مسؤول')]];
  view.innerHTML = `<div class="page narrow auth">${pageHead(L('Bon retour', 'Welcome back', 'مرحبًا بعودتك'), { back: 'profil', sub: L('Connectez-vous pour retrouver vos projets, favoris et messages.', 'Sign in to find your projects, saved items and messages.', 'سجّل الدخول لإيجاد مشاريعك ومفضلاتك ورسائلك.') })}
    <form class="card card-pad" id="lf" novalidate>
      ${field('email', L('E-mail', 'Email', 'البريد الإلكتروني'), 'email', 'autocomplete="email" required inputmode="email"')}
      ${field('password', L('Mot de passe', 'Password', 'كلمة المرور'), 'password', 'autocomplete="current-password" required')}
      <span data-err="form"></span>
      <button class="btn btn-ink btn-block mt8">${L('Se connecter', 'Sign in', 'تسجيل الدخول')}</button>
      <p class="center mt16 t-small">${L('Pas encore de compte ?', 'No account yet?', 'ليس لديك حساب؟')} <a class="link" href="#inscription">${L('Créer un compte', 'Create an account', 'إنشاء حساب')}</a></p>
    </form>
    <a class="btn btn-ghost btn-block mt12" href="#accueil">${L('Continuer en invité', 'Continue as guest', 'المتابعة كزائر')}</a>
    ${CONFIG.demo ? `<section class="demo-box mt24"><h2 class="t-h">${L('Comptes de démonstration', 'Demo accounts', 'حسابات تجريبية')}</h2><p class="t-small">${L('Mot de passe commun :', 'Shared password:', 'كلمة مرور مشتركة:')} <code>${DEMO_PASSWORD}</code></p>
      <div class="list mt8">${demos.map(([e, t]) => `<button class="li" data-demo="${e}"><span class="ic">${icon('user')}</span><span class="tx"><b>${t}</b><span>${e}</span></span>${icon('chevR', 'chev flip')}</button>`).join('')}</div></section>` : ''}</div>`;
  const f = $('#lf', view);
  const submit = async () => {
    showErrors(f, {});
    try { await api.login(f.email.value, f.password.value); toast(L('Connexion réussie', 'Signed in', 'تم تسجيل الدخول')); go(afterAuth() || (api.currentUser().role === 'admin' ? 'admin' : 'profil'), { replace: true }); }
    catch (e) { showErrors(f, { form: e.message }); }
  };
  f.onsubmit = (e) => { e.preventDefault(); submit(); };
  on(view, 'click', '[data-demo]', (e, b) => { f.email.value = b.dataset.demo; f.password.value = DEMO_PASSWORD; submit(); });
}

function signupView(view) {
  if (!role) {
    view.innerHTML = `<div class="page narrow auth">${pageHead(L('Créer un compte', 'Create an account', 'إنشاء حساب'), { back: 'profil', sub: L('Choisissez votre profil. Vous pourrez toujours explorer ASAS en invité.', 'Choose your profile. You can always explore ASAS as a guest.', 'اختر ملفك. يمكنك دائمًا استكشاف أساس كزائر.') })}
      <div class="role-grid">
        <button class="role-card" data-role="client"><span class="role-ic">${icon('house')}</span><b>${L('Client', 'Client', 'زبون')}</b><span>${L('Je construis, je rénove, je décore ou je cherche un logement.', 'I build, renovate, decorate or look for a home.', 'أبني أو أرمّم أو أزيّن أو أبحث عن سكن.')}</span><span class="arrow">${icon('arrowR')}</span></button>
        <button class="role-card" data-role="business"><span class="role-ic">${icon('briefcase')}</span><b>${L('Business', 'Business', 'أعمال')}</b><span>${L('Professionnel, artisan, bureau d\'études, magasin ou promoteur.', 'Professional, craftsman, engineering firm, store or developer.', 'مهني، حرفي، مكتب دراسات، متجر أو مرقّي.')}</span><span class="arrow">${icon('arrowR')}</span></button>
      </div>
      <p class="center mt24 t-small">${L('Déjà inscrit ?', 'Already registered?', 'مسجل مسبقًا؟')} <a class="link" href="#connexion">${L('Se connecter', 'Sign in', 'تسجيل الدخول')}</a></p></div>`;
    on(view, 'click', '[data-role]', (e, b) => { role = b.dataset.role; signupView(view); });
    return;
  }
  const biz = role === 'business';
  view.innerHTML = `<div class="page narrow auth">${pageHead(biz ? L('Compte Business', 'Business account', 'حساب أعمال') : L('Compte Client', 'Client account', 'حساب زبون'), { sub: biz ? L("Étape 1 sur 2 · vos identifiants. Vous compléterez ensuite votre dossier professionnel.", 'Step 1 of 2 · your credentials. You will then complete your professional file.', 'الخطوة 1 من 2 · بيانات الدخول. ثم تكمل ملفك المهني.') : L('Quelques informations, et votre espace est prêt.', 'A few details and your space is ready.', 'بعض المعلومات وتصبح مساحتك جاهزة.') })}
    ${biz ? '<div class="steps mb24"><i class="on"></i><i></i></div>' : ''}
    <form class="card card-pad" id="sf" novalidate>
      ${field('name', biz ? L('Nom du responsable', 'Contact person', 'اسم المسؤول') : L('Nom complet', 'Full name', 'الاسم الكامل'), 'text', 'autocomplete="name" required')}
      ${field('email', L('E-mail', 'Email', 'البريد الإلكتروني'), 'email', 'autocomplete="email" required inputmode="email"')}
      ${field('phone', L('Téléphone (facultatif)', 'Phone (optional)', 'الهاتف (اختياري)'), 'tel', 'autocomplete="tel" inputmode="tel" placeholder="05 50 12 34 56"')}
      ${field('password', L('Mot de passe', 'Password', 'كلمة المرور'), 'password', 'autocomplete="new-password" required minlength="8"')}
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label class="check"><input type="checkbox" name="terms"><span>${L("J'accepte les conditions d'utilisation et la politique de confidentialité d'ASAS.", 'I accept the ASAS terms of use and privacy policy.', 'أوافق على شروط الاستخدام وسياسة الخصوصية لأساس.')}</span></label>
      <button class="btn btn-ink btn-block mt8">${biz ? L('Continuer', 'Continue', 'متابعة') : L('Créer mon compte', 'Create my account', 'إنشاء حسابي')}</button>
      <button type="button" class="btn btn-ghost btn-block mt8" data-switch>${L('Changer de type de compte', 'Change account type', 'تغيير نوع الحساب')}</button>
    </form></div>`;
  const f = $('#sf', view);
  $('[data-switch]', view).onclick = () => { role = null; signupView(view); };
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!f.terms.checked) return showErrors(f, { terms: L('Votre accord est nécessaire.', 'Your consent is required.', 'موافقتك ضرورية.') });
    try { await api.signup({ role, name: f.name.value, email: f.email.value, phone: f.phone.value, password: f.password.value, honeypot: f.website.value }); const r = role; role = null; go(r === 'business' ? 'inscription-pro' : afterAuth() || 'profil', { replace: true }); }
    catch (er) { showErrors(f, er.fields || { terms: er.message }); }
  };
}
