// What starts the zap: a new row in the customer stories table. Each new row is one story.
export default {
  app: "zapier-tables",
  event: "new_record",
  connection: "zapier-tables",
  params: {
    // Ask the user which table their customer stories are added to, then look up its ID with their Zapier Tables connection.
    table_id: "REPLACE_TABLE_ID",
  },
};
