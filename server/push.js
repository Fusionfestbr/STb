import { store } from './store.js';

export const PUSH_SUBSCRIPTION_KEY = 'admin:push:subscription';

const DEFAULT_PUBLIC_KEY = 'BMblOgTanSeZtVWN_sp98870LHK7b4NGOagbpL6QboVsrfWsNgs9BBiciQZjQo9OIneupVsOyt2RuKOcV5gIIGQ';
const DEFAULT_PRIVATE_KEY = 'ZukNsik0Ce8bbdJjvMookCf1F2CSJHuPLOvCvYtK_4k';

let webpushCache = null;
let configuredFor = '';

async function loadWebPush() {
  if (webpushCache) return webpushCache;

  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const webpush = require('web-push');

  webpushCache = webpush;
  return webpush;
}

async function configureWebPush(webpush) {
  const publicKey = process.env.VAPID_PUBLIC_KEY || DEFAULT_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY || DEFAULT_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@meusingressos.app';
  const signature = `${publicKey}|${privateKey}|${subject}`;

  if (signature !== configuredFor) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    configuredFor = signature;
  }
}

export async function sendLoginNotification(session) {
  try {
    const rawSub = await store.get(PUSH_SUBSCRIPTION_KEY);
    if (!rawSub) return false;

    let subscription;
    try {
      subscription = JSON.parse(rawSub);
    } catch {
      return false;
    }

    if (!subscription || !subscription.endpoint) return false;

    const webpush = await loadWebPush();
    await configureWebPush(webpush);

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
    console.error('[push] Falha silenciosa ao enviar notificação:', error.message || error);

    if (error.statusCode === 410 || error.statusCode === 404) {
      try {
        await store.del(PUSH_SUBSCRIPTION_KEY);
      } catch (delError) {
        console.error('[push] Falha ao limpar inscrição expirada:', delError.message || delError);
      }
    }

    return false;
  }
}
