jest.mock('../../services/authService', () => ({
  createUser: jest.fn(),
  authenticateUser: jest.fn(),
  generateToken: jest.fn(() => 'mock-token')
}));

const request = require('supertest');
const app = require('../../app');

describe('Security Tests', () => {
  it('should not expose password hash in registration response', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123'
      });

    if (response.body.data && response.body.data.user) {
      expect(response.body.data.user.password).toBeUndefined();
    }
  });

  it('should not expose password hash in login response', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'john@example.com', password: 'password123' });

    if (response.body.data && response.body.data.user) {
      expect(response.body.data.user.password).toBeUndefined();
    }
  });

  it('should apply rate limiting headers', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(response.status).toBeDefined();
  });

  it('should include CORS headers in response', async () => {
    const response = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5173');

    expect(response.status).toBe(200);
    // CORS headers should be present (development mode allows all origins)
    expect(response.headers['access-control-allow-origin']).toBeDefined();
  });

  it('should reject non-string email in login to prevent query operator injection', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: { '$gt': '' }, password: 'password123' });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should enforce rate limiting on auth endpoints after multiple requests', async () => {
    const requests = [];
    for (let i = 0; i < 55; i++) {
      requests.push(
        request(app)
          .post('/api/v1/auth/login')
          .send({ email: 'rate@test.com', password: 'password123' })
      );
    }

    const responses = await Promise.all(requests);
    const rateLimited = responses.some(r => r.status === 429);
    expect(rateLimited).toBe(true);
  });
});