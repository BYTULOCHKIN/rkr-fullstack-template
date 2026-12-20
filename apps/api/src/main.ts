import { createApp, settings } from './app.js';
const { PORT } = settings.parse(process.env);
const app = await createApp();
await app.listen(PORT, process.env.HOST || '127.0.0.1');
console.log('API listening on port', PORT);
