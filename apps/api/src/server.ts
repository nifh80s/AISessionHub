import { buildApp } from "./app";

const port = Number(process.env.SESSION_HUB_API_PORT ?? "3001");
const host = process.env.SESSION_HUB_API_HOST ?? "127.0.0.1";

const start = async () => {
  const app = await buildApp();
  await app.listen({
    port,
    host
  });
};

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
