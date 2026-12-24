const bcrypt = require('bcrypt');

describe('bcrypt 6 authentication compatibility', () => {
  it('should load bcrypt 6 and generate a valid async hash', async () => {
    expect(require('bcrypt/package.json').version).toBe('6.0.0');

    const hash = await bcrypt.hash('migration-safe-password', 10);

    expect(hash).toMatch(/^\$2[aby]\$/);
    await expect(
      bcrypt.compare('migration-safe-password', hash)
    ).resolves.toBe(true);
  });

  it('should reject an incorrect password', async () => {
    const hash = await bcrypt.hash('migration-safe-password', 10);

    await expect(
      bcrypt.compare('different-password', hash)
    ).resolves.toBe(false);
  });

  it('should verify a safe bcrypt $2a$ format fixture', async () => {
    const salt = await bcrypt.genSalt(10, 'a');
    const fixture = await bcrypt.hash('safe-fixture-password', salt);

    expect(fixture).toMatch(/^\$2a\$10\$/);
    await expect(
      bcrypt.compare('safe-fixture-password', fixture)
    ).resolves.toBe(true);
  });

  it('should verify a safe bcrypt $2b$ format fixture', async () => {
    const salt = await bcrypt.genSalt(10, 'b');
    const fixture = await bcrypt.hash('safe-fixture-password', salt);

    expect(fixture).toMatch(/^\$2b\$10\$/);
    await expect(
      bcrypt.compare('safe-fixture-password', fixture)
    ).resolves.toBe(true);
  });

  it('should reject password mismatch for existing-format fixtures', async () => {
    const salt = await bcrypt.genSalt(10, 'b');
    const fixture = await bcrypt.hash('safe-fixture-password', salt);

    await expect(bcrypt.compare('wrong-password', fixture)).resolves.toBe(false);
  });
});
