'use strict';
/**
 * Authentication Tests — JWT Middleware + Service Layer
 */
require('dotenv').config({ path: '.env.test' });

const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_testing_only';
const { requireAuth, requireRole } = require('../src/middleware/jwtAuth');
const { verifyToken } = require('../src/services/auth.service');

// Helper factories
function makeReq(authHeader) {
    return { headers: { authorization: authHeader } };
}
function makeRes() {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json   = jest.fn().mockReturnValue(res);
    return res;
}

// ═══════════════════════════════════════════════════════
// MIDDLEWARE — no DB required
// ═══════════════════════════════════════════════════════
describe('JWT MIDDLEWARE — requireAuth', () => {

    it('calls next() with valid Bearer token', () => {
        const token = jwt.sign({ sub: 1, role: 'user', permissions: [] }, JWT_SECRET, { expiresIn: '1h' });
        const req = makeReq('Bearer ' + token);
        const res = makeRes();
        const next = jest.fn();
        requireAuth(req, res, next);
        expect(next).toHaveBeenCalledTimes(1);
        expect(req.actor.id).toBe(1);
        expect(req.actor.role).toBe('user');
    });

    it('returns 401 with no Authorization header', () => {
        const req = makeReq(undefined);
        const res = makeRes();
        const next = jest.fn();
        requireAuth(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });

    it('returns 401 with non-Bearer scheme', () => {
        const req = makeReq('Basic dXNlcjpwYXNz');
        const res = makeRes();
        const next = jest.fn();
        requireAuth(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });

    it('returns 401 with malformed token', () => {
        const req = makeReq('Bearer not.a.valid.token');
        const res = makeRes();
        const next = jest.fn();
        requireAuth(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });

    it('returns 401 when token signed with wrong secret', () => {
        const fakeToken = jwt.sign({ sub: 1, role: 'user' }, 'wrong_secret', { expiresIn: '1h' });
        const req = makeReq('Bearer ' + fakeToken);
        const res = makeRes();
        const next = jest.fn();
        requireAuth(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });

    it('returns 401 for expired token', () => {
        const expired = jwt.sign({ sub: 1, role: 'user' }, JWT_SECRET, { expiresIn: '-1s' });
        const req = makeReq('Bearer ' + expired);
        const res = makeRes();
        const next = jest.fn();
        requireAuth(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });
});

describe('JWT MIDDLEWARE — requireRole', () => {

    it('allows access when role matches', () => {
        const token = jwt.sign({ sub: 1, role: 'admin', permissions: [] }, JWT_SECRET, { expiresIn: '1h' });
        const req = makeReq('Bearer ' + token);
        const res = makeRes();
        const next = jest.fn();
        requireAuth(req, res, next);
        next.mockClear();
        requireRole('admin')(req, res, next);
        expect(next).toHaveBeenCalledTimes(1);
    });

    it('returns 403 when role does not match', () => {
        const token = jwt.sign({ sub: 1, role: 'user', permissions: [] }, JWT_SECRET, { expiresIn: '1h' });
        const req = makeReq('Bearer ' + token);
        const res = makeRes();
        const next = jest.fn();
        requireAuth(req, res, next);
        next.mockClear();
        requireRole('admin')(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(403);
    });
});

describe('JWT SERVICE — verifyToken', () => {

    it('returns null for invalid token', () => {
        expect(verifyToken('not.a.token')).toBeNull();
    });

    it('returns null for empty string', () => {
        expect(verifyToken('')).toBeNull();
    });

    it('returns payload for valid token', () => {
        const token = jwt.sign({ sub: 5, role: 'user' }, JWT_SECRET, { expiresIn: '1h' });
        const payload = verifyToken(token);
        expect(payload).not.toBeNull();
        expect(payload.sub).toBe(5);
    });

    it('returns null for token signed with wrong secret', () => {
        const bad = jwt.sign({ sub: 1 }, 'wrong', { expiresIn: '1h' });
        expect(verifyToken(bad)).toBeNull();
    });
});

// ═══════════════════════════════════════════════════════
// SERVICE LAYER — requires live PostgreSQL
// Skips gracefully when DB is offline (CI/sandbox)
// ═══════════════════════════════════════════════════════
const bcrypt = require('bcryptjs');
let db, register, login;
let dbAvailable = false;
const TEST_MARKER = '__test_' + Date.now() + '__';
const PASS = 'TestPass1!';

beforeAll(async () => {
    try {
        db = require('../models');
        await db.sequelize.authenticate();
        const svc = require('../src/services/auth.service');
        register = svc.register;
        login = svc.login;
        dbAvailable = true;
    } catch (e) {
        console.warn('[auth.test] DB unavailable - skipping service tests:', e.message);
    }
});

afterAll(async () => {
    if (!dbAvailable) return;
    try {
        const { Op } = require('sequelize');
        await db.User.destroy({ where: { username: { [Op.like]: '%' + TEST_MARKER + '%' } }, force: true });
        await db.sequelize.close();
    } catch {}
});

function dbTest(name, fn) {
    test(name, async () => {
        if (!dbAvailable) { console.warn('[SKIP] ' + name); return; }
        await fn();
    });
}

describe('REGISTER — service layer (requires DB)', () => {

    dbTest('registers user and returns JWT token', async () => {
        const result = await register({
            username: 'user_' + TEST_MARKER,
            email: 'user_' + TEST_MARKER + '@test.com',
            password: PASS,
        });
        expect(result.status).toBe(201);
        expect(result.data.token).toBeDefined();
        const payload = jwt.decode(result.data.token);
        expect(payload.role).toBe('user');
        expect(payload.sub).toBeGreaterThan(0);
    });

    dbTest('password stored as bcrypt hash not plain text', async () => {
        const email = 'hash_' + TEST_MARKER + '@test.com';
        const result = await register({ username: 'hash_' + TEST_MARKER, email, password: PASS });
        expect(result.status).toBe(201);
        const dbUser = await db.User.findOne({ where: { email } });
        expect(dbUser.password).not.toBe(PASS);
        expect(dbUser.password).toMatch(/^\$2[aby]\$/);
        expect(await bcrypt.compare(PASS, dbUser.password)).toBe(true);
    });

    dbTest('returns 409 for duplicate email', async () => {
        const email = 'dup_' + TEST_MARKER + '@test.com';
        const first = await register({ username: 'dup1_' + TEST_MARKER, email, password: PASS });
        expect(first.status).toBe(201);
        const second = await register({ username: 'dup2_' + TEST_MARKER, email, password: PASS });
        expect(second.status).toBe(409);
        expect(second.error).toMatch(/email already in use/i);
    });

    dbTest('returns 409 for duplicate username', async () => {
        const username = 'same_' + TEST_MARKER;
        const first = await register({ username, email: 'e1_' + TEST_MARKER + '@test.com', password: PASS });
        expect(first.status).toBe(201);
        const second = await register({ username, email: 'e2_' + TEST_MARKER + '@test.com', password: PASS });
        expect(second.status).toBe(409);
        expect(second.error).toMatch(/username already taken/i);
    });

    dbTest('returns 400 when fields are missing', async () => {
        expect((await register({ username: 'x', password: PASS })).status).toBe(400);
        expect((await register({ email: 'x@x.com', password: PASS })).status).toBe(400);
        expect((await register({ username: 'x', email: 'x@x.com' })).status).toBe(400);
    });
});

describe('LOGIN — service layer (requires DB)', () => {
    let testEmail;

    beforeAll(async () => {
        if (!dbAvailable) return;
        testEmail = 'login_' + TEST_MARKER + '@test.com';
        await register({ username: 'login_' + TEST_MARKER, email: testEmail, password: PASS });
    });

    dbTest('successful login returns JWT with correct payload', async () => {
        const result = await login({ email: testEmail, password: PASS });
        expect(result.data.token).toBeDefined();
        const payload = jwt.verify(result.data.token, JWT_SECRET);
        expect(payload.role).toBe('user');
        expect(payload.email).toBe(testEmail);
        expect(payload.exp).toBeGreaterThan(Date.now() / 1000);
    });

    dbTest('returns 401 for wrong password', async () => {
        const result = await login({ email: testEmail, password: 'WrongPass99!' });
        expect(result.status).toBe(401);
        expect(result.error).toMatch(/invalid email or password/i);
    });

    dbTest('returns 401 for unknown email', async () => {
        const result = await login({ email: 'ghost@nowhere.com', password: PASS });
        expect(result.status).toBe(401);
    });

    dbTest('returns 400 when credentials missing', async () => {
        expect((await login({ password: PASS })).status).toBe(400);
        expect((await login({ email: testEmail })).status).toBe(400);
    });
});
