import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './db/mongoose.js';

async function bootstrap() {
  await connectDatabase();
  const app = createApp();

  app.listen(env.PORT, () => {
    console.log(`OpenInvoice backend listening on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
