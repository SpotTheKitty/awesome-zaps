// Fridays ("4"; Monday is "0") at 9:00 AM in the account's timezone. Ask the user when they'd look at the ideas and
// set dow and hod to match.
export default {
  app: "schedule",
  event: "everyWeek",
  params: {
    dow: ["4"],
    hod: "9:00 AM",
  },
};
