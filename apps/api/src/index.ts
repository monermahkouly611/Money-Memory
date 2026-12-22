import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createDb } from "./db.js";
import { createContactSender, createEmailSender } from "./email.js";

const config = loadConfig();
const app = createApp({
  db: createDb(),
  config,
  sendLoginCode: createEmailSender(config),
  sendContactMessage: createContactSender(config),
});

app.listen(config.port, "0.0.0.0", () => {
  console.log(`api listening on port ${config.port} (${config.appEnv})`);
});
