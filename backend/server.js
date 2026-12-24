const http = require('http');
const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./config/db');
const { getConfig } = require('./config/index');
const { loadEnv } = require('./config/env');

let server;
let shutdownPromise;
let startPromise;
let shutdownHandlersRegistered = false;

const getShutdownTimeout = (configuredTimeout) => {
  const timeout = Number.isFinite(configuredTimeout)
    ? configuredTimeout
    : 10000;

  return Math.max(1, Math.min(timeout, 300000));
};

const closeHttpServer = (httpServer, timeoutMs) =>
  new Promise((resolve, reject) => {
    if (!httpServer) {
      resolve();
      return;
    }

    let settled = false;
    let timeout;
    const settle = (error) => {
      if (settled) return;
      settled = true;
      if (timeout) clearTimeout(timeout);
      if (error) reject(error);
      else resolve();
    };

    timeout = setTimeout(() => {
      if (typeof httpServer.closeAllConnections === 'function') {
        httpServer.closeAllConnections();
      }
      settle(new Error('HTTP shutdown timeout expired'));
    }, timeoutMs);

    httpServer.close((error) => {
      settle(error);
    });

    if (typeof httpServer.closeIdleConnections === 'function') {
      httpServer.closeIdleConnections();
    }
  });

const disconnectMongo = async (mongooseInstance = mongoose) => {
  if (
    mongooseInstance.connection &&
    mongooseInstance.connection.readyState !== 0
  ) {
    await mongooseInstance.disconnect();
  }
};

const shutdown = ({
  signal = 'SIGTERM',
  httpServer = server,
  timeoutMs = 10000,
  mongooseInstance = mongoose
} = {}) => {
  if (shutdownPromise) {
    return shutdownPromise;
  }

  shutdownPromise = (async () => {
    let shutdownError;
    const boundedTimeout = getShutdownTimeout(timeoutMs);

    try {
      await closeHttpServer(httpServer, boundedTimeout);
      if (httpServer === server) {
        server = undefined;
      }
    } catch (error) {
      shutdownError = error;
    }

    try {
      await disconnectMongo(mongooseInstance);
    } catch (error) {
      if (!shutdownError) {
        shutdownError = error;
      }
    }

    if (shutdownError) {
      console.error(`Shutdown error after ${signal}: ${shutdownError.message}`);
      process.exitCode = 1;
    } else {
      process.exitCode = 0;
    }

    return shutdownError ? { error: shutdownError } : { success: true };
  })();

  return shutdownPromise;
};

const startServer = ({
  appInstance = app,
  connect = connectDB,
  loadEnvironment = loadEnv,
  createHttpServer = http.createServer,
  env = process.env
} = {}) => {
  if (startPromise) {
    return startPromise;
  }

  startPromise = (async () => {
    loadEnvironment();
    const config = getConfig(env);

    await connect(config.MONGODB_URI);

    const httpServer = createHttpServer(appInstance);

    await new Promise((resolve, reject) => {
      const onError = (error) => {
        httpServer.off('listening', onListening);
        reject(error);
      };
      const onListening = () => {
        httpServer.off('error', onError);
        resolve();
      };

      httpServer.once('error', onError);
      httpServer.once('listening', onListening);
      httpServer.listen(config.PORT);
    });

    server = httpServer;
    return { app: appInstance, server: httpServer, config };
  })();

  startPromise.catch(() => {
    startPromise = undefined;
  });

  return startPromise;
};

const registerShutdownHandlers = ({
  timeoutMs = Number(process.env.SHUTDOWN_TIMEOUT_MS) || 10000
} = {}) => {
  if (shutdownHandlersRegistered) {
    return;
  }

  shutdownHandlersRegistered = true;
  const handleSignal = (signal) => {
    shutdown({
      signal,
      httpServer: server,
      timeoutMs
    });
  };

  process.once('SIGINT', () => handleSignal('SIGINT'));
  process.once('SIGTERM', () => handleSignal('SIGTERM'));
};

const run = async () => {
  try {
    await startServer();
    registerShutdownHandlers();
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exitCode = 1;
  }
};

if (require.main === module) {
  run();
}

module.exports = {
  app,
  startServer,
  shutdown,
  registerShutdownHandlers,
  closeHttpServer,
  disconnectMongo,
  getShutdownTimeout
};