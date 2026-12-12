import request from 'supertest';
import app from '../src/app.js';

describe('error handling', () => {
  test('returns 404 for unknown items and routes', async () => {
    const unknownItem = await request(app).get('/api/items/507f1f77bcf86cd799439011');
    expect(unknownItem.status).toBe(404);
    expect(unknownItem.body.success).toBe(false);

    const unknownRoute = await request(app).get('/api/not-a-route');
    expect(unknownRoute.status).toBe(404);
  });

  test('returns a client error for an invalid ObjectId', async () => {
    const response = await request(app).get('/api/items/not-an-id');
    expect(response.status).toBe(400);
  });
});
