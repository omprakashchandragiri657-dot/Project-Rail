describe('Environment loading', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  it('should load the configured .env path exactly once', () => {
    jest.doMock('dotenv', () => ({
      config: jest.fn(() => ({ parsed: {} }))
    }));

    const dotenv = require('dotenv');
    const { loadEnv } = require('../../config/env');

    loadEnv('/isolated/backend/.env');
    loadEnv('/different/backend/.env');

    expect(dotenv.config).toHaveBeenCalledTimes(1);
    expect(dotenv.config).toHaveBeenCalledWith({
      path: '/isolated/backend/.env'
    });
  });
});
