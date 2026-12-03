const { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } = require('node:crypto');
const ACCESS_SECONDS = 15 * 60;
const REFRESH_SECONDS = 7 * 24 * 60 * 60;
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const digest = value => createHash('sha256').update(value).digest('hex');
const now = () => Math.floor(Date.now() / 1000);
function sign(secret, subject, type, lifetime) {
  const issued = now();
  const data = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: subject, type, iss: 'todo-api', aud: 'todo-api', iat: issued, exp: issued + lifetime, jti: randomUUID() })}`;
  return `${data}.${createHmac('sha256', secret).update(data).digest('base64url')}`;
}
function verify(secret, token, type) {
  try {
    if (typeof token !== 'string' || token.length > 4096) return null;
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some(p => !/^[A-Za-z0-9_-]+$/.test(p))) return null;
    const expected = createHmac('sha256', secret).update(parts.slice(0, 2).join('.')).digest('base64url');
    if (parts[2].length !== expected.length || !timingSafeEqual(Buffer.from(parts[2]), Buffer.from(expected))) return null;
    const header = JSON.parse(Buffer.from(parts[0], 'base64url'));
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url'));
    // Check the token header and what the token is meant for.
    if (header.alg !== 'HS256' || header.typ !== 'JWT') return null;
    if (claims.type !== type) return null;
    if (claims.iss !== 'todo-api' || claims.aud !== 'todo-api') return null;
    if (typeof claims.sub !== 'string' || typeof claims.jti !== 'string') return null;

    // Expired tokens must not be accepted.
    if (!Number.isInteger(claims.exp) || claims.exp <= now()) return null;
    if (!Number.isInteger(claims.iat) || claims.iat > now()) return null;
    return claims;
  } catch { return null; }
}
function rateLimit(limit, windowMs) {
  const entries = new Map();
  let sweep = 0;
  return (req, res, next) => {
    const time = Date.now();
    if (time >= sweep) {
      for (const [key, value] of entries) if (value.reset <= time) entries.delete(key);
      sweep = time + windowMs;
    }
    const key = req.ip;
    let entry = entries.get(key);
    if (!entry || entry.reset <= time) {
      if (entries.size >= 10000 && !entries.has(key)) return res.set('Retry-After', '60').status(429).json({ error: 'Too many requests.' });
      entry = { count: 0, reset: time + windowMs }; entries.set(key, entry);
    }
    entry.count++;
    res.set('X-RateLimit-Limit', String(limit));
    res.set('X-RateLimit-Remaining', String(Math.max(0, limit - entry.count)));
    if (entry.count > limit) return res.set('Retry-After', String(Math.ceil((entry.reset - time) / 1000))).status(429).json({ error: 'Too many requests.' });
    next();
  };
}
function createAuth(options) {
  const { username, password, accessSecret, refreshSecret, secureCookies = false } = options;
  if (!username || !password || !accessSecret || !refreshSecret || accessSecret.length < 32 || refreshSecret.length < 32 || accessSecret === refreshSecret) throw new Error('Configure username, password and two different JWT secrets (at least 32 characters).');
  const salt = randomBytes(16);
  const passwordHash = scryptSync(password, salt, 64);
  const sessions = new Map();
  const cookie = { httpOnly: true, secure: secureCookies, sameSite: 'strict', path: '/' };
  const getCookie = req => (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('refreshToken='))?.slice(13);
  const fail = res => res.status(401).json({ error: 'Invalid or expired credentials.' });
  function issue(res, user) {
    for (const [key, expires] of sessions) if (expires <= now()) sessions.delete(key);
    const token = sign(refreshSecret, user, 'refresh', REFRESH_SECONDS);
    sessions.set(digest(token), now() + REFRESH_SECONDS);
    res.cookie('refreshToken', token, { ...cookie, maxAge: REFRESH_SECONDS * 1000 });
    return res.set('Cache-Control', 'no-store').json({ accessToken: sign(accessSecret, user, 'access', ACCESS_SECONDS), tokenType: 'Bearer', expiresIn: ACCESS_SECONDS });
  }
  return {
    login(req, res) {
      const body = req.body;
      if (!body || typeof body.username !== 'string' || typeof body.password !== 'string' || body.password.length > 1024) return res.status(400).json({ error: 'Username and password are required.' });
      const valid = timingSafeEqual(scryptSync(body.password, salt, 64), passwordHash);
      if (!valid || body.username !== username) return fail(res);
      const old = getCookie(req); if (old) sessions.delete(digest(old));
      return issue(res, username);
    },
    refresh(req, res) {
      const token = getCookie(req);
      const claims = verify(refreshSecret, token, 'refresh');
      if (!claims || claims.sub !== username || !sessions.delete(digest(token))) return fail(res);
      return issue(res, claims.sub);
    },
    logout(req, res) {
      const token = getCookie(req); if (token) sessions.delete(digest(token));
      res.clearCookie('refreshToken', cookie).set('Cache-Control', 'no-store').status(204).end();
    },
    requireAccess(req, res, next) {
      const match = /^Bearer ([^ ]+)$/i.exec(req.headers.authorization || '');
      const claims = verify(accessSecret, match?.[1], 'access');
      if (!claims || claims.sub !== username) return res.set('WWW-Authenticate', 'Bearer').status(401).json({ error: 'Valid access token required.' });
      req.user = claims.sub; next();
    }
  };
}
module.exports = { createAuth, rateLimit, sign, verify };
