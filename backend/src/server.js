import express from 'express';
import cors from 'cors';
import * as store from './store.js';

const app = express();
app.use(cors());
app.use(express.json());

const tokenOf = (req) => (req.headers.authorization || '').replace(/^Bearer /, '');
const send = (fn) => (req, res) => {
  try {
    res.json(fn(req));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
};
// Runs an action as the signed-in user, then returns the fresh state plus a short message for the toast.
const run = (fn) => send((req) => {
  const u = store.userFor(tokenOf(req));
  const message = fn(u, req.body || {}, req.params);
  return { state: store.getState(u), message };
});

app.post('/api/auth/signup', send((req) => store.signup(req.body || {})));
app.post('/api/auth/login', send((req) => store.login(req.body || {})));
app.post('/api/auth/logout', send((req) => { store.logout(tokenOf(req)); return { ok: true }; }));

app.get('/api/state', send((req) => ({ state: store.getState(store.userFor(tokenOf(req))) })));
app.post('/api/rentals', run((u, b) => store.requestRent(u, b.itemId, b.days)));
app.post('/api/rentals/:id/approve', run((u, b, p) => store.approve(u, +p.id)));
app.post('/api/rentals/:id/pickup', run((u, b, p) => store.pickup(u, +p.id, b.otp)));
app.post('/api/rentals/:id/return', run((u, b, p) => store.ret(u, +p.id, b.otp)));
app.post('/api/items', run((u, b) => store.listItem(u, b)));
app.post('/api/reset', run(() => { store.reset(); return 'Demo data reset'; }));

export default app;
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3001;

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CampusVault API running on port ${PORT}`);
  });
}
