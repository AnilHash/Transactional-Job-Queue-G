import { startApi } from './api/server.js';
import { startWorker } from './core/worker.js';
import { startJanitor } from './core/janitor.js';

const MODE = process.env.MODE || 'all';

async function main() {
  if (MODE === 'api' || MODE === 'all') {
    await startApi();
  }

  if (MODE === 'worker' || MODE === 'all') {
    // Start the polling loop
    startWorker();
  }

  if (MODE === 'janitor' || MODE === 'all') {
    // Start the cleanup interval
    startJanitor();
  }
}

main().catch(console.error);