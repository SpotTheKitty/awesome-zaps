// What starts the zap: once a week, Mondays at 8:00 AM in the account's timezone ("0" is Monday). Ask the user when
// they plan their week; add a second day, like "2" for Wednesday, for a midweek check.
export default {
  app: "schedule",
  event: "everyWeek",
  params: { dow: ["0"], hod: "8:00 AM" },
};
