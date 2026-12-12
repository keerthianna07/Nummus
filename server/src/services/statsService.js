import Item from '../models/Item.js';

export async function getStats(today = new Date()) {
  const todayOnly = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const [result] = await Item.aggregate([
    {
      $group: {
        _id: null,
        moneyAtRisk: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, '$amount', 0] } },
        moneySaved: { $sum: { $cond: [{ $eq: ['$status', 'handled'] }, '$amount', 0] } },
        activeCount: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        overdueCount: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'active'] }, { $lt: ['$deadline', todayOnly] }] }, 1, 0] } }
      }
    }
  ]);
  return result || { moneyAtRisk: 0, moneySaved: 0, activeCount: 0, overdueCount: 0 };
}
