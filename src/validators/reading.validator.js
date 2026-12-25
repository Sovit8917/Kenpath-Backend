const { z } = require('zod');
const { todayIn } = require('../utils/date');

const SLOTS = {
  MORNING_FASTING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
};

const REQUIRED = 'Please enter a glucose value.';
const RANGE = 'Value must be between 40 and 600 mg/dl.';

// Accepts 120 or "120"; rejects blanks, decimals and other types.
const value = z.preprocess(
  (v) => {
    if (v === null || (typeof v === 'string' && v.trim() === '')) return undefined;
    return typeof v === 'string' ? Number(v) : v;
  },
  z
    .number({ error: (issue) => (issue.input === undefined ? REQUIRED : RANGE) })
    .int(RANGE)
    .min(40, RANGE)
    .max(600, RANGE)
);

const date = z.iso.date('Please enter a valid date.');

function createReadingSchema(timeZone) {
  return z.object({
    // YYYY-MM-DD strings compare correctly as text.
    date: date.refine((d) => d <= todayIn(timeZone), 'Date cannot be in the future.'),
    slot: z.enum(Object.keys(SLOTS), 'Please select a valid time slot.'),
    value,
  });
}

module.exports = { SLOTS, date, createReadingSchema };
