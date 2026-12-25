// All arithmetic is in UTC on calendar dates, so server time zone has no effect.
const format = (date) => date.toISOString().slice(0, 10);

const periods = {
  daily: (day) => ({ from: day, to: day }),
  monthToDate: (day) => ({ from: `${day.slice(0, 7)}-01`, to: day }),
  previousMonth: (day) => {
    const [year, month] = day.split('-').map(Number);
    // Month index is zero-based; day 0 means the last day of the month before.
    return {
      from: format(new Date(Date.UTC(year, month - 2, 1))),
      to: format(new Date(Date.UTC(year, month - 1, 0))),
    };
  },
};

module.exports = periods;
