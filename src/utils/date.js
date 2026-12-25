// Calendar date (YYYY-MM-DD) in the given time zone, independent of server settings.
const todayIn = (timeZone, now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

module.exports = { todayIn };
