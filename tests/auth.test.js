jest.mock('svg-captcha', () => ({
  create: jest.fn(() => ({
    text: 'A2B3',
    data: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  })),
}));

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');
const config = require('../config/env');
const { logout } = require('../controllers/authController');

const validRegistration = (overrides = {}) => ({
  firstname: 'John',
  lastname: 'Doe',
  email: 'john@example.com',
  phone: '9876543210',
  dob: '2000-01-01',
  gender: 'Male',
  qualification: 'Degree',
  password: 'Password123!',
  captcha: 'A2B3',
  ...overrides,
});

const createUser = (overrides = {}) => User.create({
  fullname: { firstname: 'Jane', lastname: 'Doe' },
  email: 'jane@example.com',
  phone: '9876543211',
  dob: '2000-01-01',
  gender: 'Female',
  qualification: 'Degree',
  password: 'Password123!',
  ...overrides,
});

// Use a test database
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/unisphere_test_auth';

jest.setTimeout(300000);

beforeAll(async () => {
  await mongoose.connect(MONGO_URL, { family: 4 });
});

afterAll(async () => {
  await mongoose.connection.db.dropDatabase();
  await mongoose.connection.close();
});

beforeEach(async () => {
  await User.deleteMany({});
});

describe('Auth API', () => {
  describe('GET /api/v1/auth/captcha', () => {
    it('should return an SVG captcha', async () => {
      const res = await request(app).get('/api/v1/auth/captcha');
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('image/svg+xml');
    });
  });

  describe('POST /api/v1/auth/register', () => {
    it('registers with the CAPTCHA session and returns an HTTP-only cookie without a JSON token in cookie mode', async () => {
      const browser = request.agent(app);
      await browser.get('/api/v1/auth/captcha');

      const res = await browser
        .post('/api/v1/auth/register')
        .set('X-Auth-Mode', 'cookie')
        .send(validRegistration());

      expect(res.status).toBe(201);
      expect(res.body.data.user.email).toBe('john@example.com');
      expect(res.body.data.token).toBeUndefined();
      expect(res.headers['set-cookie'].some((cookie) => /token=.*HttpOnly/i.test(cookie))).toBe(true);

      const restored = await browser.get('/api/v1/auth/me');
      expect(restored.status).toBe(200);
      expect(restored.body.data.user.email).toBe('john@example.com');
    });

    it('should return 400 if captcha is missing', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        firstname: 'John',
        lastname: 'Doe',
        email: 'john@example.com',
        phone: '1234567890',
        dob: '2000-01-01',
        gender: 'Male',
        qualification: 'Degree',
        password: 'Password123!',
      });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('logs in with a CAPTCHA session and restores the user from the cookie', async () => {
      await createUser();
      const browser = request.agent(app);
      await browser.get('/api/v1/auth/captcha');

      const res = await browser
        .post('/api/v1/auth/login')
        .set('X-Auth-Mode', 'cookie')
        .send({ email: 'jane@example.com', password: 'Password123!', captcha: 'A2B3' });

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('jane@example.com');
      expect(res.body.data.token).toBeUndefined();
      expect(res.headers['set-cookie'].some((cookie) => /token=.*HttpOnly/i.test(cookie))).toBe(true);

      const restored = await browser.get('/api/v1/auth/me');
      expect(restored.status).toBe(200);
      expect(restored.body.data.user.email).toBe('jane@example.com');
    });

    it('preserves the legacy JSON token response for existing API clients', async () => {
      await createUser();
      const client = request.agent(app);
      await client.get('/api/v1/auth/captcha');

      const res = await client.post('/api/v1/auth/login').send({
        email: 'jane@example.com',
        password: 'Password123!',
        captcha: 'A2B3',
      });

      expect(res.status).toBe(200);
      expect(typeof res.body.data.token).toBe('string');
      expect(res.headers['set-cookie'].some((cookie) => /token=.*HttpOnly/i.test(cookie))).toBe(true);
    });

    it('should return 400 if captcha is missing', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'john@example.com',
        password: 'Password123!',
      });
      expect(res.status).toBe(400);
    });
  });

  describe('JWT and logout lifecycle', () => {
    it('clears the token and session cookies and rejects later current-user requests on logout', async () => {
      await createUser();
      const browser = request.agent(app);
      await browser.get('/api/v1/auth/captcha');
      await browser.post('/api/v1/auth/login').send({
        email: 'jane@example.com',
        password: 'Password123!',
        captcha: 'A2B3',
      });

      const logoutResponse = await browser.post('/api/v1/auth/logout');
      expect(logoutResponse.status).toBe(200);
      expect(logoutResponse.headers['set-cookie'].some((cookie) => /token=;/i.test(cookie))).toBe(true);
      expect(logoutResponse.headers['set-cookie'].some((cookie) => /connect\.sid=;/i.test(cookie))).toBe(true);

      const currentUser = await browser.get('/api/v1/auth/me');
      expect(currentUser.status).toBe(401);
    });

    it('rejects expired JWTs and clears their cookie', async () => {
      const user = await createUser();
      const token = jwt.sign({ id: user._id }, config.jwtSecret, { expiresIn: '-1s' });

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', `token=${token}`);

      expect(res.status).toBe(401);
      expect(res.headers['set-cookie'].some((cookie) => /token=;/i.test(cookie))).toBe(true);
    });

    it('rejects malformed JWTs', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', 'token=not-a-jwt');

      expect(res.status).toBe(401);
    });

    it('clears cookies and reports failure if the session store cannot destroy the session', async () => {
      const response = {
        clearCookie: jest.fn(),
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
      };

      await logout(
        { session: { destroy: (callback) => callback(new Error('store unavailable')) } },
        response,
        jest.fn()
      );

      expect(response.clearCookie).toHaveBeenCalledWith('token', expect.objectContaining({ httpOnly: true }));
      expect(response.clearCookie).toHaveBeenCalledWith('connect.sid', expect.objectContaining({ httpOnly: true }));
      expect(response.status).toHaveBeenCalledWith(500);
      expect(response.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'error' }));
    });
  });
});

describe('Jobs API', () => {
  describe('GET /api/v1/jobs', () => {
    it('should return all jobs', async () => {
      const res = await request(app).get('/api/v1/jobs');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(Array.isArray(res.body.data.jobs)).toBe(true);
    });
  });
});

describe('Health Check', () => {
  describe('GET /health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.message).toContain('running');
    });
  });
});
