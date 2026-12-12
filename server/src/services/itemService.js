import Item from '../models/Item.js';
import ApiError from '../utils/ApiError.js';
import { calculateDeadline, normalizeDateOnly } from './deadlineService.js';

function preparePayload(input) {
  if (input.deadlineMode === 'duration') {
    const durationValue = Number(input.durationValue ?? input.durationDays);
    const durationUnit = input.durationUnit || 'days';
    const startDateInput = input.startDate;
    const startDate = normalizeDateOnly(startDateInput);
    input.startDate = startDate;
    input.durationValue = durationValue;
    input.durationUnit = durationUnit;
    input.deadline = calculateDeadline(input.deadlineMode, null, startDateInput, durationValue, durationUnit);
    input.durationDays = Math.round((input.deadline.getTime() - startDate.getTime()) / 86400000);
  } else {
    input.startDate = undefined;
    input.durationValue = undefined;
    input.durationUnit = undefined;
    input.durationDays = undefined;
    input.deadline = normalizeDateOnly(input.deadline);
  }
  if (input.currency) input.currency = input.currency.toUpperCase();
  return input;
}

export async function createItem(input) {
  try { return await Item.create(preparePayload({ ...input, status: 'active' })); }
  catch (error) {
    if (error.message === 'Invalid date') throw new ApiError(400, 'Invalid date value');
    if (error.message.startsWith('Invalid duration')) throw new ApiError(400, error.message);
    throw error;
  }
}

export async function seedSampleItems() {
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const deadlineIn = days => new Date(today.getTime() + days * 86400000);
  const samples = [
    { title: 'Echo Music trial', type: 'trial', amount: 699, currency: 'INR', provider: 'Echo Music', notes: 'Cancel before the introductory offer ends.', deadline: deadlineIn(-2) },
    { title: 'Wireless headphones', type: 'return', amount: 8499, currency: 'INR', provider: 'Sound House', notes: 'Check the fit before the return window closes.', deadline: deadlineIn(2) },
    { title: 'Bookshop gift card', type: 'gift_card', amount: 1500, currency: 'INR', provider: 'Paper & Pine', notes: 'Use the remaining balance before expiry.', deadline: deadlineIn(3) },
    { title: 'Laptop warranty', type: 'warranty', amount: 5999, currency: 'INR', provider: 'Northstar Electronics', notes: 'Review coverage before the warranty expires.', deadline: deadlineIn(5) },
    { title: 'Weekend jacket', type: 'return', amount: 3299, currency: 'INR', provider: 'Threadline', notes: 'Return if the size is not right.', deadline: deadlineIn(7) },
    { title: 'Cloud storage promotion', type: 'trial', amount: 1199, currency: 'INR', provider: 'CloudNest', notes: 'Review the plan before the promotional period ends.', deadline: deadlineIn(30) }
  ].map(item => ({ ...item, deadlineMode: 'fixed', status: 'active' }));

  return Item.insertMany(samples);
}

export async function listItems({ type, status = 'active', sort = 'deadline' }) {
  const filter = {};
  if (type) filter.type = type;
  if (status) filter.status = status;
  const items = await Item.find(filter).lean();
  return items.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
}

export async function getItem(id) {
  const item = await Item.findById(id);
  if (!item) throw new ApiError(404, 'Item not found');
  return item;
}

export async function updateItem(id, input) {
  const item = await getItem(id);
  try {
    const payload = preparePayload({ ...input });
    Object.assign(item, payload);
    await item.save();
    return item;
  } catch (error) {
    if (error.message === 'Invalid date') throw new ApiError(400, 'Invalid date value');
    if (error.message.startsWith('Invalid duration')) throw new ApiError(400, error.message);
    throw error;
  }
}

export async function deleteItem(id) {
  const item = await getItem(id);
  await item.deleteOne();
}

export async function handleItem(id, outcome) {
  const item = await getItem(id);
  if (item.status === 'handled') throw new ApiError(400, 'Item is already handled');
  item.status = 'handled';
  item.handledOutcome = outcome;
  item.handledAt = new Date();
  await item.save();
  return item;
}
