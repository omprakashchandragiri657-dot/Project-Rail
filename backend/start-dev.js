/**
 * RailReserve local development runner.
 *
 * Starts an in-memory MongoDB (mongodb-memory-server), then launches the
 * Express server with MONGODB_URI pointing at it. No external MongoDB
 * account is required for local development/demo purposes.
 */
const { MongoMemoryServer } = require('mongodb-memory-server');
const { spawn } = require('child_process');
const path = require('path');

let mongod;
let serverProcess;

async function main() {
  try {
    console.log('[start-dev] Starting in-memory MongoDB...');
    mongod = await MongoMemoryServer.create({
      instance: {
        port: 27017,
      },
    });
    const uri = mongod.getUri();
    console.log(`[start-dev] In-memory MongoDB ready at ${uri}`);

    const env = {
      ...process.env,
      MONGODB_URI: uri,
    };

    serverProcess = spawn('node', ['server.js'], {
      cwd: path.resolve(__dirname),
      env,
      stdio: 'inherit',
    });

    serverProcess.on('close', (code) => {
      console.log(`[start-dev] Backend process exited with code ${code}`);
      cleanup().then(() => process.exit(code ?? 0));
    });

    serverProcess.on('error', (err) => {
      console.error('[start-dev] Failed to spawn backend:', err.message);
      cleanup().then(() => process.exit(1));
    });
  } catch (err) {
    console.error('[start-dev] Failed to start in-memory MongoDB:', err.message);
    await cleanup();
    process.exit(1);
  }
}

async function cleanup() {
  try {
    if (serverProcess && !serverProcess.killed) {
      serverProcess.kill('SIGTERM');
    }
  } catch (_) {
    /* ignore */
  }
  try {
    if (mongod) {
      await mongod.stop();
    }
  } catch (_) {
    /* ignore */
  }
}

process.on('SIGINT', async () => {
  console.log('\n[start-dev] Shutting down...');
  await cleanup();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await cleanup();
  process.exit(0);
});

main();
