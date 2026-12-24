const request = require('supertest');
const app = require('../app');

describe('Health Endpoint', () => {
  it('should return 200 and health message', async () => {
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('RailReserve backend is running');
  });
});