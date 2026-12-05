require("dotenv").config();
const m = require("mysql2/promise");
(async () => {
  const c = await m.createConnection({
    host: process.env.DBHOST, port: process.env.DBPORT, user: process.env.DBUSER,
    password: process.env.DBPASS || process.env.DBPASSWORD, database: process.env.DBNAME,
  });
  const [logs] = await c.query("SELECT id, contact_mobile, status, delivery_status, meta_msg_id, delivery_time, LEFT(error_message,200) err FROM beta_campaign_logs WHERE campaign_id='KjGWEFkcnc'");
  console.log("== campaign logs"); logs.forEach((l) => console.log(JSON.stringify(l)));
  const [conv] = await c.query("SELECT id, type, route, status, metaChatId, createdAt FROM beta_conversation WHERE uid='zgMy6IyIF27fLw85UgNayvvXPk0OqqQd' ORDER BY id DESC LIMIT 8");
  console.log("== latest conversation rows"); conv.forEach((l) => console.log(JSON.stringify(l)));
  await c.end();
})().catch((e) => console.log("ERR", e.message));
