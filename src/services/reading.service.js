const AppError = require('../utils/AppError');
const { SLOTS } = require('../validators/reading.validator');

const MAX_PER_DAY = 4;
const toDate = (day) => new Date(`${day}T00:00:00Z`);
const toResponse = ({ id, date, slot, value }) => ({
  id,
  date: date.toISOString().slice(0, 10),
  slot,
  value,
});
const notFound = () => new AppError(404, 'Reading not found.');

// Every query includes userId, so users can only reach their own readings.
function createReadingService(prisma) {
  async function assertSlotFree(userId, date, slot, excludeId) {
    const where = { userId, date, ...(excludeId && { id: { not: excludeId } }) };
    if ((await prisma.glucoseReading.count({ where })) >= MAX_PER_DAY) {
      throw new AppError(409, 'You can add only 4 readings per day.');
    }
    if (await prisma.glucoseReading.findFirst({ where: { ...where, slot } })) {
      throw duplicate(slot);
    }
  }

  const duplicate = (slot) =>
    new AppError(409, `You already have ${slot === 'MORNING_FASTING' ? 'a' : 'an'} ${SLOTS[slot]} reading for this date.`);


  // The database constraint catches requests that race past the checks above.
  async function write(slot, operation) {
    try {
      return toResponse(await operation());
    } catch (err) {
      if (err.code === 'P2002') throw duplicate(slot);
      if (err.code === 'P2025') throw notFound();
      throw err;
    }
  }

  return {
    async list(userId, day) {
      const rows = await prisma.glucoseReading.findMany({
        where: { userId, ...(day && { date: toDate(day) }) },
        orderBy: [{ date: 'desc' }, { slot: 'asc' }],
      });
      return rows.map(toResponse);
    },

    async create(userId, input) {
      const data = { ...input, date: toDate(input.date), userId };
      await assertSlotFree(userId, data.date, data.slot);
      return write(data.slot, () => prisma.glucoseReading.create({ data }));
    },

    async update(userId, id, input) {
      const where = { id, userId };
      if (!(await prisma.glucoseReading.findFirst({ where }))) throw notFound();
      const data = { ...input, date: toDate(input.date) };
      await assertSlotFree(userId, data.date, data.slot, id);
      return write(data.slot, () => prisma.glucoseReading.update({ where, data }));
    },

    async remove(userId, id) {
      const { count } = await prisma.glucoseReading.deleteMany({ where: { id, userId } });
      if (!count) throw notFound();
    },
  };
}

module.exports = createReadingService;
