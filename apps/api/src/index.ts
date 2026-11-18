import { apiEnvSchema } from "@money-memory/shared";
import { createApp } from "./app";

const env = apiEnvSchema.parse(process.env);

createApp().listen(env.PORT, () => {
  console.log(JSON.stringify({ msg: "api listening", port: env.PORT }));
});
