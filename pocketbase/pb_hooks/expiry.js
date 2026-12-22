// Dates are calendar days. Midnight after the last day in Asia/Kolkata
// (UTC+05:30) is 18:30 UTC on that same calendar date.
module.exports = (day) => day ? day + " 18:30:00.000Z" : "";
