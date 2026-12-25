// Converts between YYYY-MM-DD strings and the DATE column.
const toDate = (day) => new Date(`${day}T00:00:00Z`);
const toResponse = ({ id, date, slot, value }) => ({
  id,
  date: date.toISOString().slice(0, 10),
  slot,
  value,
});

module.exports = { toDate, toResponse };
