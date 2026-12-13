import { assertSameOrigin, readJson, requireMethod, sendJson } from '../../server/http.js';
import { requireAdmin } from '../../server/auth.js';
import { store } from '../../server/store.js';

export const PUSH_SUBSCRIPTION_KEY = 'admin:push:subscription';

export default async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;
  if (!assertSameOrigin(req, res)) return;

  const current = await requireAdmin(req, res);
  if (!current) return;

  const body = await readJson(req);

  if (body && body.unsubscribe === true) {
    await store.del(PUSH_SUBSCRIPTION_KEY);
    return sendJson(res, 200, { ok: true, unsubscribed: true });
  }

  if (!body || typeof body !== 'object' || !body.endpoint) {
    return sendJson(res, 400, { error: 'invalid_subscription' });
  }

  await store.set(PUSH_SUBSCRIPTION_KEY, JSON.stringify(body));

  return sendJson(res, 200, { ok: true });
}
