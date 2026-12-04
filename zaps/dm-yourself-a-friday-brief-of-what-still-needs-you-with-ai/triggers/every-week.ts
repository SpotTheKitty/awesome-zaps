// Fridays ("4"; Monday is "0") at noon Eastern. Ask the user when they wrap up their week and set hod and the
// timezone to match.
export default {
  app: "schedule",
  event: "everyWeek",
  params: {
    dow: ["4"],
    hod: "12:00 PM",
    timezone_override: "America/New_York",
  },
};
