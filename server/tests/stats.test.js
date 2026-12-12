import request from 'supertest';
import app from '../src/app.js';

describe('statistics', () => {
  test('aggregates active risk, handled savings, active count, and overdue count', async () => {
    await request(app).post('/api/items').send({
      title: 'Overdue trial', type: 'trial', amount: 500, currency: 'INR',
      deadlineMode: 'fixed', deadline: '2020-01-01'
    });
    const gift = await request(app).post('/api/items').send({
      title: 'Gift card', type: 'gift_card', amount: 750, currency: 'INR',
      deadlineMode: 'fixed', deadline: '2030-01-01'
    });
    await request(app).patch(`/api/items/${gift.body.data._id}/handle`).send({ outcome: 'used' });

    const stats = await request(app).get('/api/stats');
    expect(stats.status).toBe(200);
    expect(stats.body.data).toEqual(expect.objectContaining({
      moneyAtRisk: 500,
      moneySaved: 750,
      activeCount: 1,
      overdueCount: 1
    }));
  });
});
