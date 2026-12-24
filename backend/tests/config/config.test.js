describe('Backend Configuration', () => {
  const { ConfigError, validateConfig, getConfig } =
    require('../../config/index');

  it('should reject missing MONGODB_URI', () => {
    expect(() =>
      validateConfig({ JWT_SECRET: 'test-secret' })
    ).toThrow(ConfigError);
  });

  it('should reject missing JWT_SECRET', () => {
    expect(() =>
      validateConfig({ MONGODB_URI: 'mongodb://isolated.example/test' })
    ).toThrow(ConfigError);
  });

  it('should preserve MONGODB_URI and existing defaults', () => {
    const config = getConfig({
      MONGODB_URI: 'mongodb://isolated.example/railreserve_test',
      JWT_SECRET: 'test-secret'
    });

    expect(config.MONGODB_URI).toBe(
      'mongodb://isolated.example/railreserve_test'
    );
    expect(config.PORT).toBe(5000);
    expect(config.NODE_ENV).toBe('development');
    expect(config.JWT_EXPIRES_IN).toBe('1d');
  });

  it('should not substitute MONGODB_URL', () => {
    expect(() =>
      validateConfig({
        MONGODB_URL: 'mongodb://isolated.example/test',
        JWT_SECRET: 'test-secret'
      })
    ).toThrow(/MONGODB_URI/);
  });

  it('should include all missing required names in the error', () => {
    expect(() => validateConfig({})).toThrow(
      /MONGODB_URI.*JWT_SECRET/
    );
  });
});
