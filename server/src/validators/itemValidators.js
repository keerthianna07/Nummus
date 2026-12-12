import { body, param, query } from 'express-validator';

const types = ['trial', 'return', 'gift_card', 'warranty'];
const modes = ['fixed', 'duration'];
const outcomes = ['cancelled', 'returned', 'used', 'other'];

const dateOnly = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

export const itemValidation = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 120 }),
  body('type').isIn(types).withMessage('Choose a valid item type'),
  body('amount').isFloat({ min: 0 }).withMessage('Amount must be zero or greater').toFloat(),
  body('currency').optional().isString().matches(/^[A-Za-z]{3}$/).withMessage('Currency must be a three-letter code'),
  body('deadlineMode').isIn(modes).withMessage('Choose a valid deadline mode'),
  body('deadline').if(body('deadlineMode').equals('fixed')).custom(dateOnly).withMessage('Deadline must be a valid date'),
  body('startDate').if(body('deadlineMode').equals('duration')).custom(dateOnly).withMessage('Start date must be a valid date'),
  body('durationValue').optional().if(body('deadlineMode').equals('duration')).isInt({ min: 1 }).withMessage('Duration must be a positive whole number').toInt(),
  body('durationUnit').optional().if(body('deadlineMode').equals('duration')).isIn(['days', 'months', 'years']).withMessage('Choose days, months, or years'),
  body('durationDays').optional().if(body('deadlineMode').equals('duration')).isInt({ min: 1 }).withMessage('Duration must be a positive whole number').toInt(),
  body().custom((_, { req }) => {
    if (req.body.deadlineMode !== 'duration') return true;
    const hasValue = req.body.durationValue !== undefined;
    const hasUnit = req.body.durationUnit !== undefined;
    const hasLegacyDays = req.body.durationDays !== undefined;
    if (hasValue !== hasUnit) throw new Error('Provide both duration value and unit');
    if (!hasValue && !hasLegacyDays) throw new Error('A duration is required');
    return true;
  }),
  body('notes').optional({ nullable: true }).isString().isLength({ max: 1000 }),
  body('provider').optional({ nullable: true }).isString().isLength({ max: 120 })
];

export const handleValidation = [
  body('outcome').isIn(outcomes).withMessage('Choose a valid handled outcome')
];

export const idValidation = [param('id').isMongoId().withMessage('Invalid item ID')];

export const listValidation = [
  query('type').optional().isIn(types),
  query('status').optional().isIn(['active', 'handled']),
  query('sort').optional().isIn(['deadline', 'urgency'])
];
