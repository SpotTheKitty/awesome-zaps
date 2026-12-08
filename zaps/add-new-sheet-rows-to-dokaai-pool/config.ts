export const SPREADSHEET_ID = "REPLACE_SPREADSHEET_ID"; // Ask the user which sheet lists the people to add, then look up its ID (the long ID in the sheet's URL) with their Google Sheets connection. The trigger watches it.
export const WORKSHEET_ID = "REPLACE_WORKSHEET_ID"; // Ask the user which tab lists the people to add, then look up its ID with the same connection. The trigger watches it too.
export const PROJECT_ID = "REPLACE_DOKAAI_PROJECT_ID"; // Ask the user which Dokaai project the customers belong to, then look up its ID with their Dokaai connection.
export const POOL_ID = "REPLACE_DOKAAI_POOL_ID"; // Ask the user which customer pool the people join. Look up from PROJECT_ID with the same Dokaai connection.

export const CUSTOMER_ID_COLUMN = "COL$A";
export const EMAIL_COLUMN = "COL$B";
export const PHONE_COLUMN = "COL$C";
export const NAME_COLUMN = "COL$D";
