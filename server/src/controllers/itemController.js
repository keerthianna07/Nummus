import * as itemService from '../services/itemService.js';

export async function list(req, res) {
  res.json({ success: true, data: await itemService.listItems(req.query) });
}
export async function create(req, res) {
  res.status(201).json({ success: true, data: await itemService.createItem(req.body) });
}
export async function seed(req, res) {
  res.status(201).json({ success: true, data: await itemService.seedSampleItems() });
}
export async function getOne(req, res) {
  res.json({ success: true, data: await itemService.getItem(req.params.id) });
}
export async function update(req, res) {
  res.json({ success: true, data: await itemService.updateItem(req.params.id, req.body) });
}
export async function remove(req, res) {
  await itemService.deleteItem(req.params.id);
  res.status(204).send();
}
export async function handle(req, res) {
  res.json({ success: true, data: await itemService.handleItem(req.params.id, req.body.outcome) });
}
