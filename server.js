const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const url = require('url');

const PORT = process.env.PORT || 3000;
const SESSION_TTL_MS = 1000 * 60 * 60 * 8;
const DATA_PATH = path.join(__dirname, 'data', 'hub-data.json');
const USERS_PATH = path.join(__dirname, 'data', 'users.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const SESSION_COOKIE = 'hub_session';

const sessions = new Map();

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function saveJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function parseCookies(req) {
  const cookieHeader = req.headers.cookie || '';
  return cookieHeader.split(';').reduce((acc, pair) => {
    const [key, ...rest] = pair.trim().split('=');
    if (!key) return acc;
    acc[key] = decodeURIComponent(rest.join('='));
    return acc;
  }, {});
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(payload));
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath);
  const mimeTypes = {
    '.html': 'text/html; charset=UTF-8',
    '.css': 'text/css; charset=UTF-8',
    '.js': 'application/javascript; charset=UTF-8',
    '.json': 'application/json; charset=UTF-8',
    '.svg': 'image/svg+xml'
  };

  fs.readFile(filePath, (err, content) => {
    if (err) {
      sendJson(res, 404, { error: 'Not found' });
      return;
    }

    res.writeHead(200, {
      'Content-Type': mimeTypes[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(content);
  });
}

function collectBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1e6) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function timingSafeEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function verifyPassword(password, storedHash) {
  const [salt, hash] = storedHash.split(':');
  const derived = crypto.pbkdf2Sync(password, salt, 120000, 64, 'sha512').toString('hex');
  return timingSafeEqual(derived, hash);
}

function getSession(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;

  const session = sessions.get(token);
  if (!session) return null;

  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }

  session.expiresAt = Date.now() + SESSION_TTL_MS;
  return session;
}

function requireAuth(req, res) {
  const session = getSession(req);
  if (!session) {
    sendJson(res, 401, { error: 'Unauthorized' });
    return null;
  }
  return session;
}

function sanitizeDataForRole(data, role) {
  if (role === 'viewer') {
    return {
      ...data,
      tasks: data.tasks.map(task => ({ ...task, editable: false })),
      permissions: ['read']
    };
  }

  return {
    ...data,
    tasks: data.tasks.map(task => ({ ...task, editable: true })),
    permissions: role === 'admin' ? ['read', 'write', 'manage'] : ['read', 'write']
  };
}

function cleanupSessions() {
  const now = Date.now();
  for (const [token, value] of sessions.entries()) {
    if (value.expiresAt < now) {
      sessions.delete(token);
    }
  }
}

setInterval(cleanupSessions, 1000 * 60 * 15);

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self';");

  const parsed = url.parse(req.url, true);
  const { pathname } = parsed;

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    try {
      const body = await collectBody(req);
      const users = loadJson(USERS_PATH);
      const user = users.find(item => item.username === body.username);

      if (!user || !verifyPassword(body.password || '', user.passwordHash)) {
        sendJson(res, 401, { error: 'Invalid credentials' });
        return;
      }

      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, {
        username: user.username,
        role: user.role,
        expiresAt: Date.now() + SESSION_TTL_MS
      });

      res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${SESSION_TTL_MS / 1000}`);
      sendJson(res, 200, {
        message: 'Authenticated',
        user: {
          username: user.username,
          role: user.role,
          displayName: user.displayName
        }
      });
      return;
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
  }

  if (req.method === 'POST' && pathname === '/api/auth/logout') {
    const cookies = parseCookies(req);
    if (cookies[SESSION_COOKIE]) sessions.delete(cookies[SESSION_COOKIE]);
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=deleted; HttpOnly; Path=/; SameSite=Strict; Max-Age=0`);
    sendJson(res, 200, { message: 'Logged out' });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/session') {
    const session = getSession(req);
    if (!session) {
      sendJson(res, 200, { authenticated: false });
      return;
    }
    sendJson(res, 200, { authenticated: true, user: { username: session.username, role: session.role } });
    return;
  }

  if (req.method === 'GET' && pathname === '/health') {
    sendJson(res, 200, { status: 'ok', service: '3i-baird-operational-hub' });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/hub') {
    const session = requireAuth(req, res);
    if (!session) return;

    const data = loadJson(DATA_PATH);
    const response = sanitizeDataForRole(data, session.role);
    sendJson(res, 200, { ...response, currentUser: session });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/tasks/update') {
    const session = requireAuth(req, res);
    if (!session) return;
    if (session.role === 'viewer') {
      sendJson(res, 403, { error: 'Insufficient privileges' });
      return;
    }

    try {
      const body = await collectBody(req);
      const { taskId, status } = body;
      const allowed = ['Not Started', 'In Progress', 'Completed'];
      if (!allowed.includes(status)) {
        sendJson(res, 400, { error: 'Invalid status' });
        return;
      }

      const data = loadJson(DATA_PATH);
      const task = data.tasks.find(item => item.id === taskId);
      if (!task) {
        sendJson(res, 404, { error: 'Task not found' });
        return;
      }

      task.status = status;
      if (status === 'In Progress' && !task.dateStarted) {
        task.dateStarted = new Date().toISOString().slice(0, 10);
      }
      if (status === 'Completed') {
        task.dateCompleted = new Date().toISOString().slice(0, 10);
      }

      saveJson(DATA_PATH, data);
      sendJson(res, 200, { message: 'Task updated', task });
      return;
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
  }

  if (pathname === '/') {
    sendFile(res, path.join(PUBLIC_DIR, 'index.html'));
    return;
  }

  const safePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (safePath.startsWith(PUBLIC_DIR) && fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
    sendFile(res, safePath);
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`3i BAIRD Operational Hub running on http://localhost:${PORT}`);
});
