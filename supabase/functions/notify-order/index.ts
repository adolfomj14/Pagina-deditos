// Supabase Edge Function: notify-order
// Se dispara por Database Webhook cuando entra un INSERT en public.orders
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY') || '';
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY') || '';
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') || 'mailto:admin@deditoscali.com';

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);
}

Deno.serve(async req => {
  try {
    const payload = await req.json();
    const order = payload.record || payload;
    if (!order || !order.order_code) {
      return new Response(JSON.stringify({ ok: false, error: 'Sin pedido' }), { status: 400 });
    }

    const sb = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: subs, error } = await sb.from('push_subscriptions').select('*');
    if (error) throw error;
    if (!subs || !subs.length) {
      return new Response(JSON.stringify({ ok: true, sent: 0 }), { headers: { 'Content-Type': 'application/json' } });
    }

    const totalFmt = '$' + Math.round(order.total || 0).toLocaleString('es-CO');
    const body = JSON.stringify({
      title: `🥢 Nuevo pedido #${order.order_code}`,
      body: `${order.customer_name} · ${totalFmt} · ${order.when_text || ''}`,
      tag: `order-${order.order_code}`,
      url: '/admin.html'
    });

    let sent = 0;
    for (const s of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          body
        );
        sent++;
      } catch (err: any) {
        // Si el navegador revocó o expiró la suscripción (404 / 410), la limpiamos
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await sb.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
        }
      }
    }

    return new Response(JSON.stringify({ ok: true, sent }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ ok: false, error: e.message }), { status: 500 });
  }
});
