const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const assert = require('node:assert/strict');
const { after, afterEach, before, beforeEach, describe, it } = require('node:test');

describe('Stage 4: MongoDB transaction verification', () => {
  let replSet;
  let connection;
  let Parent;
  let Ledger;
  let runId;
  let otherRunId;

  const cleanupRun = async (targetRunId) => {
    if (!targetRunId) {
      return;
    }

    await Promise.all([
      Parent.deleteMany({ runId: targetRunId }),
      Ledger.deleteMany({ runId: targetRunId })
    ]);
  };

  const withTransaction = async (callback) => {
    const session = await connection.startSession();
    try {
      return await session.withTransaction(() => callback(session));
    } finally {
      await session.endSession();
    }
  };

  before(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    connection = await mongoose
      .createConnection(replSet.getUri(), {
        dbName: 'stage4-transaction-verification'
      })
      .asPromise();

    const parentSchema = new mongoose.Schema(
      {
        runId: { type: String, required: true },
        key: { type: String, required: true },
        value: { type: String, required: true }
      },
      { collection: 'stage4_parents' }
    );
    parentSchema.index({ runId: 1, key: 1 }, { unique: true });

    const ledgerSchema = new mongoose.Schema(
      {
        runId: { type: String, required: true },
        parentId: { type: mongoose.Schema.Types.ObjectId, required: true },
        event: { type: String, required: true }
      },
      { collection: 'stage4_ledger' }
    );

    Parent = connection.model('Stage4Parent', parentSchema);
    Ledger = connection.model('Stage4Ledger', ledgerSchema);
    await Promise.all([Parent.init(), Ledger.init()]);
  });

  after(async () => {
    if (connection) {
      await connection.close();
    }
    if (replSet) {
      await replSet.stop();
    }
  });

  beforeEach(() => {
    runId = new mongoose.Types.ObjectId().toString();
    otherRunId = undefined;
  });

  afterEach(async () => {
    await cleanupRun(runId);
    await cleanupRun(otherRunId);
  });

  it('commits writes to multiple collections', async () => {
    await withTransaction(async (session) => {
      const [parent] = await Parent.create(
        [{ runId, key: 'commit', value: 'committed' }],
        { session }
      );
      await Ledger.create(
        [{ runId, parentId: parent._id, event: 'committed' }],
        { session }
      );
    });

    assert.equal(await Parent.countDocuments({ runId, key: 'commit' }), 1);
    assert.equal(await Ledger.countDocuments({ runId, event: 'committed' }), 1);
  });

  it('rolls back all writes after an injected failure', async () => {
    await assert.rejects(
      withTransaction(async (session) => {
        const [parent] = await Parent.create(
          [{ runId, key: 'rollback', value: 'must not persist' }],
          { session }
        );
        await Ledger.create(
          [{ runId, parentId: parent._id, event: 'must not persist' }],
          { session }
        );
        throw new Error('injected transaction failure');
      }),
      /injected transaction failure/
    );

    assert.equal(await Parent.countDocuments({ runId }), 0);
    assert.equal(await Ledger.countDocuments({ runId }), 0);
  });

  it('keeps both collections atomic on commit and rollback', async () => {
    await withTransaction(async (session) => {
      const [parent] = await Parent.create(
        [{ runId, key: 'atomic-commit', value: 'committed' }],
        { session }
      );
      await Ledger.create(
        [{ runId, parentId: parent._id, event: 'commit' }],
        { session }
      );
    });

    assert.equal(await Parent.countDocuments({ runId, key: 'atomic-commit' }), 1);
    assert.equal(await Ledger.countDocuments({ runId, event: 'commit' }), 1);

    await assert.rejects(
      withTransaction(async (session) => {
        const [parent] = await Parent.create(
          [{ runId, key: 'atomic-rollback', value: 'not committed' }],
          { session }
        );
        await Ledger.create(
          [{ runId, parentId: parent._id, event: 'rollback' }],
          { session }
        );
        throw new Error('injected atomicity failure');
      }),
      /injected atomicity failure/
    );

    assert.equal(await Parent.countDocuments({ runId, key: 'atomic-rollback' }), 0);
    assert.equal(await Ledger.countDocuments({ runId, event: 'rollback' }), 0);
  });

  it('handles concurrent commits and rejects a concurrent duplicate key', async () => {
    await Promise.all(
      ['concurrent-a', 'concurrent-b'].map((key) =>
        withTransaction(async (session) => {
          const [parent] = await Parent.create(
            [{ runId, key, value: key }],
            { session }
          );
          await Ledger.create(
            [{ runId, parentId: parent._id, event: key }],
            { session }
          );
        })
      )
    );
    assert.equal(await Parent.countDocuments({ runId }), 2);
    assert.equal(await Ledger.countDocuments({ runId }), 2);

    const duplicateResults = await Promise.allSettled(
      [1, 2].map(() =>
        withTransaction(async (session) => {
          const [parent] = await Parent.create(
            [{ runId, key: 'duplicate', value: 'same key' }],
            { session }
          );
          await Ledger.create(
            [{ runId, parentId: parent._id, event: 'duplicate' }],
            { session }
          );
        })
      )
    );
    const fulfilled = duplicateResults.filter(({ status }) => status === 'fulfilled');
    const rejected = duplicateResults.filter(({ status }) => status === 'rejected');

    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.equal(rejected[0].reason.code, 11000);
    assert.equal(await Parent.countDocuments({ runId, key: 'duplicate' }), 1);
    assert.equal(await Ledger.countDocuments({ runId, event: 'duplicate' }), 1);
  });

  it('cleans up one run without affecting another run', async () => {
    otherRunId = new mongoose.Types.ObjectId().toString();
    await Parent.create([
      { runId, key: 'current-run', value: 'temporary' },
      { runId: otherRunId, key: 'other-run', value: 'isolated' }
    ]);

    await cleanupRun(runId);

    assert.equal(await Parent.countDocuments({ runId }), 0);
    assert.equal(await Parent.countDocuments({ runId: otherRunId }), 1);

    await cleanupRun(otherRunId);
    assert.equal(await Parent.countDocuments({ runId: otherRunId }), 0);
  });
});
