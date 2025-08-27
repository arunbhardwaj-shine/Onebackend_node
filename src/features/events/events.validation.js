import { body } from 'express-validator';

export const eventValidationRules = [
  body('heading').notEmpty().isString().isLength({ max: 512 }),
  body('article').optional().isString(),
  body('date').notEmpty().isISO8601(),
  body('event_end_date').notEmpty().isISO8601().custom((value, { req }) => {
    if (new Date(value) < new Date(req.body.date)) {
      throw new Error('event_end_date must be after or equal to date');
    }
    return true;
  }),
  body('timezone').notEmpty().isString().isLength({ max: 64 }),
  body('start_time').notEmpty().matches(/^([01]\d|2[0-3]):([0-5]\d)$/),
  body('end_time').notEmpty().matches(/^([01]\d|2[0-3]):([0-5]\d)$/),
  body('address').notEmpty().isString().isLength({ max: 512 }),
  body('image_url').notEmpty().isURL(),
  body('is_registered').optional(),
  body('link').optional(),
  body('event_material').optional().isArray(),
  body('event_material.*.id').optional().isInt(),
  body('event_material.*.file_type').notEmpty().isString(),
  body('event_material.*.title').notEmpty().isString().isLength({ max: 512 }),
  body('event_material.*.event_url').notEmpty(),
  body('event_material.*.description').optional().isString().isLength({ max: 1024 })
];
