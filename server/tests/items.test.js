import request from 'supertest';
import app from '../src/app.js';
import { calculateDeadline } from '../src/services/deadlineService.js';

describe('Nummus items API', () => {
  test('calculates month and year boundaries as calendar dates', () => {
    expect(calculateDeadline('duration', null, '2026-12-13', 6, 'months').toISOString())
      .toBe('2027-06-13T00:00:00.000Z');
    expect(calculateDeadline('duration', null, '2026-12-13', 1, 'years').toISOString())
      .toBe('2027-12-13T00:00:00.000Z');
    expect(calculateDeadline('duration', null, '2026-08-31', 6, 'months').toISOString())
      .toBe('2027-02-28T00:00:00.000Z');
    expect(calculateDeadline('duration', null, '2024-02-29', 1, 'years').toISOString())
      .toBe('2025-02-28T00:00:00.000Z');
  });

  test('creates fixed and duration items and lists active items', async () => {
    const fixed = await request(app).post('/api/items').send({
      title: 'Stream trial', type: 'trial', amount: 499, currency: 'INR',
      deadlineMode: 'fixed', deadline: '2027-01-15'
    });
    expect(fixed.status).toBe(201);
    expect(fixed.body.data.deadline).toBe('2027-01-15T00:00:00.000Z');

    const duration = await request(app).post('/api/items').send({
      title: 'Shopping return', type: 'return', amount: 2500, currency: 'INR',
      deadlineMode: 'duration', startDate: '2027-01-01', durationDays: 7
    });
    expect(duration.status).toBe(201);
    expect(duration.body.data.deadline).toBe('2027-01-08T00:00:00.000Z');

    const list = await request(app).get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(2);
  });

  test('rejects invalid creation payload', async () => {
    const response = await request(app).post('/api/items').send({
      title: '', type: 'invalid', amount: -1, currency: 'X',
      deadlineMode: 'duration', startDate: '', durationDays: 0
    });
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  test('seeds six active items covering all types and urgency buckets', async () => {
    const response = await request(app).post('/api/items/seed');
    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(6);
    expect(response.body.data.every(item => item.status === 'active')).toBe(true);

    const types = new Set(response.body.data.map(item => item.type));
    expect(types).toEqual(new Set(['trial', 'return', 'gift_card', 'warranty']));

    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const buckets = new Set(response.body.data.map(item => {
      const daysAway = Math.round((new Date(item.deadline).getTime() - today) / 86400000);
      if (daysAway < 0) return 'overdue';
      if (daysAway <= 3) return 'due-soon';
      if (daysAway <= 7) return 'due-in-7';
      return 'later';
    }));
    expect(buckets).toEqual(new Set(['overdue', 'due-soon', 'due-in-7', 'later']));

    const activeItems = await request(app).get('/api/items?status=active');
    expect(activeItems.status).toBe(200);
    expect(activeItems.body.data).toHaveLength(6);
  });

  test('calculates calendar month and year deadlines and stores equivalent days', async () => {
    const monthItem = await request(app).post('/api/items').send({
      title: 'Six-month warranty', type: 'warranty', amount: 1200, currency: 'INR',
      deadlineMode: 'duration', startDate: '2026-12-13', durationValue: 6, durationUnit: 'months'
    });
    expect(monthItem.status).toBe(201);
    expect(monthItem.body.data.deadline).toBe('2027-06-13T00:00:00.000Z');
    expect(monthItem.body.data.durationDays).toBe(182);
    expect(monthItem.body.data.durationValue).toBe(6);
    expect(monthItem.body.data.durationUnit).toBe('months');

    const yearItem = await request(app).post('/api/items').send({
      title: 'One-year trial', type: 'trial', amount: 500, currency: 'INR',
      deadlineMode: 'duration', startDate: '2026-12-13', durationValue: 1, durationUnit: 'years'
    });
    expect(yearItem.status).toBe(201);
    expect(yearItem.body.data.deadline).toBe('2027-12-13T00:00:00.000Z');
    expect(yearItem.body.data.durationDays).toBe(365);
  });

  test('updates, handles, and deletes an item', async () => {
    const created = await request(app).post('/api/items').send({
      title: 'Gift card', type: 'gift_card', amount: 1000,
      currency: 'INR', deadlineMode: 'fixed', deadline: '2027-03-01'
    });
    const id = created.body.data._id;
    const updated = await request(app).put(`/api/items/${id}`).send({
      title: 'Updated card', type: 'gift_card', amount: 900,
      currency: 'INR', deadlineMode: 'fixed', deadline: '2027-03-10'
    });
    expect(updated.status).toBe(200);
    expect(updated.body.data.amount).toBe(900);

    const handled = await request(app).patch(`/api/items/${id}/handle`).send({ outcome: 'used' });
    expect(handled.status).toBe(200);
    expect(handled.body.data.status).toBe('handled');
    expect(handled.body.data.handledAt).toBeTruthy();

    const deleted = await request(app).delete(`/api/items/${id}`);
    expect(deleted.status).toBe(204);
  });
});
