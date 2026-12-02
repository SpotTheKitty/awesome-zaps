// What starts the zap: a reply to a nurture email gets the user's nurture-replies label in Gmail.
export default {
  app: "gmail",
  event: "label_message_v2",
  connection: "gmail",
  params: {
    // Ask the user which Gmail label their nurture replies get (set up a Gmail filter if they have none), then look up its ID with their Gmail connection.
    label_ids: "REPLACE_NURTURE_LABEL_ID",
  },
};
