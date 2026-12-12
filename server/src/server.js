import app from './app.js';
import { env } from './config/env.js';
import { closeDatabase, connectDatabase } from './config/db.js';

async function start() {
  await connectDatabase(env.mongoUri);
  const server = app.listen(env.port, () => console.log(`Nummus API listening on http://localhost:${env.port}`));
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      server.close(async () => {
        await closeDatabase();
        process.exit(0);
      });
    });
  }
}
start().catch(error => {
  console.error('Unable to start Nummus API', error);
  process.exit(1);
});
