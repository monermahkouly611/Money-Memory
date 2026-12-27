import { createApp } from "./app.js";
import type { BillingProvider } from "./billing/provider.js";
import { salesBlockers } from "./billing/ready.js";
import { loadConfig } from "./config.js";
import { createDb } from "./db.js";
import { createContactSender, createEmailSender, createEmailTransport } from "./email.js";

const config = loadConfig();
if (config.trustProxyHops === null) console.log("limits per network address are off: TRUST_PROXY_HOPS is not set");
// No payment provider is connected. Sales cannot open by mistake: the start stops and says why.
const billingProviders: BillingProvider[] = [];
const blockers = salesBlockers({ salesOpen: config.salesOpen, providers: billingProviders });
if (blockers.length > 0) throw new Error(`SALES_OPEN=true is refused: ${blockers.join("; ")}`);
// One transport for all email, so the Gmail access token is shared and cached once.
const transport = createEmailTransport(config);
const app = createApp({
  db: createDb(),
  config,
  sendLoginCode: createEmailSender(config, transport),
  sendContactMessage: createContactSender(config, transport),
  billingProviders,
});

app.listen(config.port, "0.0.0.0", () => {
  console.log(`api listening on port ${config.port} (${config.appEnv})`);
});
