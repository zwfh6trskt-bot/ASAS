// Edge Function « send-email » — vide la file email_outbox via un fournisseur transactionnel.
// Secrets (jamais dans le frontend) : RESEND_API_KEY, MAIL_FROM (ex. "ASAS <no-reply@asas.dz>").
// Déclenchement : pg_cron chaque minute, ou webhook base de données sur insertion dans email_outbox.
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  // Seuls l'ordonnanceur et les webhooks internes (clé service) peuvent appeler cette fonction.
  if (req.headers.get('authorization') !== `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`) return new Response('forbidden', { status: 403 });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: active } = await db.from('settings').select('value').eq('key', 'emails_active').single();
  if (active?.value !== true) return Response.json({ skipped: 'emails inactive (adresses asas.dz non encore actives)' });

  const { data: queue } = await db.from('email_outbox').select('*').eq('status', 'queued').order('created_at').limit(25);
  let sent = 0;
  for (const m of queue ?? []) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: Deno.env.get('MAIL_FROM'), to: [m.to_address], subject: m.subject, text: m.body }),
    });
    if (r.ok) { sent++; await db.from('email_outbox').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', m.id); }
    else await db.from('email_outbox').update({ status: 'error', error: (await r.text()).slice(0, 500) }).eq('id', m.id);
  }
  return Response.json({ sent });
});
