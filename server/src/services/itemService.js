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
