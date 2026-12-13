import { createRequire } from 'node:module';
import { store } from './store.js';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

export const PUSH_SUBSCRIPTION_KEY = 'admin:push:subscription';

// Configura as chaves VAPID
const publicKey = process.env.VAPID_PUBLIC_KEY || 'BMblOgTanSeZtVWN_sp98870LHK7b4NGOagbpL6QboVsrfWsNgs9BBiciQZjQo9OIneupVsOyt2RuKOcV5gIIGQ';
const privateKey = process.env.VAPID_PRIVATE_KEY || 'ZukNsik0Ce8bbdJjvMookCf1F2CSJHuPLOvCvYtK_4k';
const subject = process.env.VAPID_SUBJECT || 'mailto:admin@meusingressos.app';

if (publicKey && privateKey) {
  webpush.setVapidDetails(subject, publicKey, privateKey);
}

export async function sendLoginNotification(session) {
  try {
    const rawSub = await store.get(PUSH_SUBSCRIPTION_KEY);
    if (!rawSub) return false;

    const subscription = JSON.parse(rawSub);
    if (!subscription || !subscription.endpoint) return false;

    const name = session.guestName || (session.role === 'admin' ? 'Administrador' : 'Convidado');
    const title = 'Novo login detectado';
    const body = `${name} acabou de acessar o aplicativo usando ${session.deviceLabel || 'um dispositivo'}.`;

    const payload = JSON.stringify({
      title,
      body,
      icon: 'assets/icon-192.png',
      badge: 'assets/icon-192.png',
      data: {
        url: 'admin.html'
      }
    });

    await webpush.sendNotification(subscription, payload);
    return true;
  } catch (error) {
    console.error('[push] Falha ao enviar notificação:', error.message);
    // Se a inscrição expirou ou é inválida (410 Gone / 404), podemos limpar
    if (error.statusCode === 410 || error.statusCode === 404) {
      await store.del(PUSH_SUBSCRIPTION_KEY);
    }
    return false;
  }
}
