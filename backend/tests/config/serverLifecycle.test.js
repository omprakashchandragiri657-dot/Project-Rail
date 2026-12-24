const { EventEmitter } = require('events');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

describe('Server Lifecycle', () => {
  let lifecycle;

  beforeEach(() => {
    jest.resetModules();
    lifecycle = require('../../server');
    process.exitCode = undefined;
  });

  afterEach(() => {
    process.exitCode = undefined;
  });

  it('should not create an HTTP listener when imported', () => {
    expect(lifecycle.app).toBeDefined();
  });

  it('should validate before connecting', async () => {
    const connect = jest.fn();
    const createHttpServer = jest.fn();

    await expect(
      lifecycle.startServer({
        connect,
        createHttpServer,
        loadEnvironment: jest.fn(),
        env: {}
      })
    ).rejects.toThrow(/MONGODB_URI.*JWT_SECRET/);

    expect(connect).not.toHaveBeenCalled();
    expect(createHttpServer).not.toHaveBeenCalled();
  });

  it('should connect before creating or starting the HTTP listener', async () => {
    const events = [];
    const httpServer = new EventEmitter();
    httpServer.listen = jest.fn(() => {
      events.push('listen');
      process.nextTick(() => httpServer.emit('listening'));
      return httpServer;
    });

    const connect = jest.fn(async () => {
      events.push('connect');
    });
    const createHttpServer = jest.fn((appInstance) => {
      events.push('create');
      return httpServer;
    });

    await lifecycle.startServer({
      appInstance: {},
      connect,
      createHttpServer,
      loadEnvironment: jest.fn(),
      env: {
        MONGODB_URI: 'mongodb://isolated.example/test',
        JWT_SECRET: 'test-secret',
        PORT: '5123'
      }
    });

    expect(events).toEqual(['connect', 'create', 'listen']);
  });

  it('should reuse one startup promise and not create a second listener', async () => {
    const httpServer = new EventEmitter();
    httpServer.listen = jest.fn(() => {
      process.nextTick(() => httpServer.emit('listening'));
      return httpServer;
    });
    const connect = jest.fn().mockResolvedValue(undefined);
    const createHttpServer = jest.fn(() => httpServer);
    const options = {
      connect,
      createHttpServer,
      loadEnvironment: jest.fn(),
      env: {
        MONGODB_URI: 'mongodb://isolated.example/test',
        JWT_SECRET: 'test-secret'
      }
    };

    const first = lifecycle.startServer(options);
    const second = lifecycle.startServer(options);

    expect(second).toBe(first);
    await first;

    expect(connect).toHaveBeenCalledTimes(1);
    expect(createHttpServer).toHaveBeenCalledTimes(1);
  });

  it('should register each shutdown signal handler once', () => {
    const sigintBefore = process.listeners('SIGINT');
    const sigtermBefore = process.listeners('SIGTERM');

    lifecycle.registerShutdownHandlers({ timeoutMs: 100 });
    lifecycle.registerShutdownHandlers({ timeoutMs: 100 });

    const sigintAfter = process.listeners('SIGINT');
    const sigtermAfter = process.listeners('SIGTERM');
    const sigintAdded = sigintAfter.filter(
      listener => !sigintBefore.includes(listener)
    );
    const sigtermAdded = sigtermAfter.filter(
      listener => !sigtermBefore.includes(listener)
    );

    expect(sigintAdded).toHaveLength(1);
    expect(sigtermAdded).toHaveLength(1);

    for (const listener of sigintAdded) {
      process.removeListener('SIGINT', listener);
    }
    for (const listener of sigtermAdded) {
      process.removeListener('SIGTERM', listener);
    }
  });

  it('should not create an HTTP server after connection failure', async () => {
    const originalError = new Error('isolated connection failure');
    const connect = jest.fn().mockRejectedValue(originalError);
    const createHttpServer = jest.fn();

    await expect(
      lifecycle.startServer({
        connect,
        createHttpServer,
        loadEnvironment: jest.fn(),
        env: {
          MONGODB_URI: 'mongodb://isolated.example/test',
          JWT_SECRET: 'test-secret'
        }
      })
    ).rejects.toBe(originalError);

    expect(createHttpServer).not.toHaveBeenCalled();
  });

  it('should safely handle shutdown before HTTP server creation', async () => {
    const mongooseInstance = {
      connection: { readyState: 0 },
      disconnect: jest.fn()
    };

    const result = await lifecycle.shutdown({
      signal: 'SIGTERM',
      httpServer: undefined,
      timeoutMs: 100,
      mongooseInstance
    });

    expect(result).toEqual({ success: true });
  });

  it('should close HTTP server and disconnect MongoDB once', async () => {
    const httpServer = {
      close: jest.fn((callback) => callback()),
      closeIdleConnections: jest.fn(),
      closeAllConnections: jest.fn()
    };
    const mongooseInstance = {
      connection: { readyState: 1 },
      disconnect: jest.fn().mockResolvedValue(undefined)
    };

    await lifecycle.shutdown({
      signal: 'SIGINT',
      httpServer,
      timeoutMs: 100,
      mongooseInstance
    });

    expect(httpServer.close).toHaveBeenCalledTimes(1);
    expect(httpServer.closeIdleConnections).toHaveBeenCalledTimes(1);
    expect(mongooseInstance.disconnect).toHaveBeenCalledTimes(1);
  });

  it('should share one shutdown result for repeated signals', async () => {
    const mongooseInstance = {
      connection: { readyState: 0 },
      disconnect: jest.fn()
    };

    const first = lifecycle.shutdown({
      signal: 'SIGTERM',
      httpServer: undefined,
      timeoutMs: 100,
      mongooseInstance
    });
    const second = lifecycle.shutdown({
      signal: 'SIGINT',
      httpServer: undefined,
      timeoutMs: 100,
      mongooseInstance
    });

    expect(second).toBe(first);
  });

  it('should force-close connections and report timeout', async () => {
    const httpServer = {
      close: jest.fn(),
      closeIdleConnections: jest.fn(),
      closeAllConnections: jest.fn()
    };
    const mongooseInstance = {
      connection: { readyState: 0 },
      disconnect: jest.fn()
    };

    const result = await lifecycle.shutdown({
      signal: 'SIGTERM',
      httpServer,
      timeoutMs: 5,
      mongooseInstance
    });

    expect(httpServer.closeAllConnections).toHaveBeenCalled();
    expect(result.error).toBeInstanceOf(Error);
  });

  it('should restart a watched test process without duplicate processes', async () => {
    const tempDir = fs.mkdtempSync(
      path.join(os.tmpdir(), 'railreserve-watch-')
    );
    const watchedFile = path.join(tempDir, 'watched.js');
    fs.writeFileSync(
      watchedFile,
      "console.log('watch-ready'); setInterval(() => {}, 1000);\n"
    );

    const node22 = 'C:\\\\tools\\\\node-v22.24.0-win-x64\\\\node.exe';
    const child = spawn(node22, ['--watch', watchedFile], {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    const output = [];
    child.stdout.on('data', data => output.push(data.toString()));
    child.stderr.on('data', data => output.push(data.toString()));

    const waitForOutput = (marker, timeoutMs = 5000) =>
      new Promise((resolve, reject) => {
        const started = Date.now();
        const timer = setInterval(() => {
          if (output.join('').includes(marker)) {
            clearInterval(timer);
            resolve();
          } else if (Date.now() - started > timeoutMs) {
            clearInterval(timer);
            reject(new Error(`Timed out waiting for ${marker}`));
          }
        }, 25);
      });

    try {
      await waitForOutput('watch-ready');
      fs.writeFileSync(
        watchedFile,
        "console.log('watch-restarted'); setInterval(() => {}, 1000);\n"
      );
      await waitForOutput('watch-restarted');

      expect(output.join('')).toContain('watch-ready');
      expect(output.join('')).toContain('watch-restarted');
    } finally {
      child.kill('SIGTERM');
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  }, 15000);
});
