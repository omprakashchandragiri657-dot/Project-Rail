class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

const validateConfig = (env = process.env) => {
  const missing = ['MONGODB_URI', 'JWT_SECRET'].filter(
    (key) => typeof env[key] !== 'string' || env[key].trim().length === 0
  );

  if (missing.length > 0) {
    throw new ConfigError(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }

  return true;
};

const getConfig = (env = process.env) => {
  validateConfig(env);

  return {
    PORT: env.PORT || 5000,
    NODE_ENV: env.NODE_ENV || 'development',
    MONGODB_URI: env.MONGODB_URI,
    JWT_SECRET: env.JWT_SECRET,
    JWT_EXPIRES_IN: env.JWT_EXPIRES_IN || '1d',
    CORS_ALLOWED_ORIGINS: env.CORS_ALLOWED_ORIGINS,
    SHUTDOWN_TIMEOUT_MS: env.SHUTDOWN_TIMEOUT_MS
      ? parseInt(env.SHUTDOWN_TIMEOUT_MS, 10)
      : 10000
  };
};

module.exports = {
  ConfigError,
  validateConfig,
  getConfig
};