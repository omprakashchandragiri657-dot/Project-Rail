const { normalizeStop, stopsAreEqual, runIdempotentSeed } = require('../seedRunner');

function makeFakeModels({ stations = [], trains = [], onStationSave, onTrainSave, callOrder = [] } = {}) {
  const stationStore = new Map(stations.map((s) => [s.stationCode, { ...s }]));
  const trainStore = new Map(trains.map((t) => [t.trainNumber, { ...t }]));

  function FakeStation(doc) {
    this._doc = { ...doc };
    this.save = async () => {
      callOrder.push(`station.save:${this._doc.stationCode}`);
      if (onStationSave) await onStationSave(this._doc);
      if (stationStore.has(this._doc.stationCode)) {
        const err = new Error('E11000 duplicate key error');
        err.code = 11000;
        throw err;
      }
      stationStore.set(this._doc.stationCode, { ...this._doc });
      return this._doc;
    };
  }
  FakeStation.init = jest.fn(async () => {
    callOrder.push('station.init');
  });
  FakeStation.findOne = jest.fn(({ stationCode }) => ({
    lean: async () => (stationStore.has(stationCode) ? { ...stationStore.get(stationCode) } : null)
  }));
  FakeStation.findOneAndUpdate = jest.fn(async ({ stationCode }, update, opts) => {
    callOrder.push(`station.update:${stationCode}`);
    expect(opts).toMatchObject({ runValidators: true });
    const existing = stationStore.get(stationCode);
    const updated = { ...existing, ...update.$set };
    stationStore.set(stationCode, updated);
    return updated;
  });

  function wrapTrainDoc(raw) {
    const state = { ...raw };
    return {
      get trainNumber() { return state.trainNumber; },
      get trainName() { return state.trainName; },
      get isActive() { return state.isActive; },
      get stops() { return state.stops; },
      get coachCategories() { return state.coachCategories; },
      set(patch) {
        Object.assign(state, patch);
      },
      async save() {
        callOrder.push(`train.save:${state.trainNumber}`);
        if (onTrainSave) await onTrainSave(state);
        trainStore.set(state.trainNumber, { ...state });
        return state;
      }
    };
  }

  function FakeTrain(doc) {
    return wrapTrainDoc(doc);
  }
  FakeTrain.init = jest.fn(async () => {
    callOrder.push('train.init');
  });
  FakeTrain.findOne = jest.fn(async ({ trainNumber }) => {
    const found = trainStore.get(trainNumber);
    return found ? wrapTrainDoc(found) : null;
  });

  return { FakeStation, FakeTrain, stationStore, trainStore };
}

const sampleDataset = () => ({
  stations: [
    { stationCode: 'ALP', stationName: 'Alpha' },
    { stationCode: 'BET', stationName: 'Beta' }
  ],
  trains: [
    {
      trainNumber: '12001',
      trainName: 'Alpha Beta Exp',
      isActive: true,
      stops: [
        { stationCode: 'ALP', stopOrder: 1, departureTime: '08:00', dayOffset: 0, distanceKm: 0 },
        { stationCode: 'BET', stopOrder: 2, arrivalTime: '10:00', dayOffset: 0, distanceKm: 120 }
      ]
    }
  ]
});

describe('seedRunner', () => {
  test('normalizeStop and stopsAreEqual ignore _id and stop array ordering', () => {
    const a = [
      { _id: 'id2', stationCode: 'BET', stopOrder: 2, arrivalTime: '10:00', dayOffset: 0, distanceKm: 120 },
      { _id: 'id1', stationCode: 'ALP', stopOrder: 1, departureTime: '08:00', dayOffset: 0, distanceKm: 0 }
    ];
    const b = [
      { stationCode: 'ALP', stopOrder: 1, departureTime: '08:00', dayOffset: 0, distanceKm: 0 },
      { stationCode: 'BET', stopOrder: 2, arrivalTime: '10:00', dayOffset: 0, distanceKm: 120 }
    ];
    expect(normalizeStop(a[0])).toEqual({
      stationCode: 'BET',
      stopOrder: 2,
      arrivalTime: '10:00',
      departureTime: null,
      dayOffset: 0,
      distanceKm: 120
    });
    expect(stopsAreEqual(a, b)).toBe(true);
  });

  test('awaits Model.init() before writes and reports inserted, then unchanged on rerun', async () => {
    const callOrder = [];
    const { FakeStation, FakeTrain } = makeFakeModels({ callOrder });
    const dataset = sampleDataset();

    const first = await runIdempotentSeed(dataset, {
      StationModel: FakeStation,
      TrainModel: FakeTrain
    });
    expect(first.stations).toEqual({ inserted: 2, updated: 0, unchanged: 0, failed: 0 });
    expect(first.trains).toEqual({ inserted: 1, updated: 0, unchanged: 0, failed: 0 });
    expect(first.errors).toHaveLength(0);
    expect(FakeStation.init).toHaveBeenCalledTimes(1);
    expect(FakeTrain.init).toHaveBeenCalledTimes(1);
    expect(callOrder.indexOf('station.init')).toBeLessThan(callOrder.indexOf('station.save:ALP'));
    expect(callOrder.indexOf('train.init')).toBeLessThan(callOrder.indexOf('station.save:ALP'));

    const second = await runIdempotentSeed(dataset, {
      StationModel: FakeStation,
      TrainModel: FakeTrain
    });
    expect(second.stations).toEqual({ inserted: 0, updated: 0, unchanged: 2, failed: 0 });
    expect(second.trains).toEqual({ inserted: 0, updated: 0, unchanged: 1, failed: 0 });
  });

  test('updates changed docs while preserving city/state, coachCategories, and existing isActive', async () => {
    const existingCoachCategories = [
      { name: 'SL', seatCount: 72, racLimit: 10, reservationCharge: 20, ratePerKm: 0.5 }
    ];
    const { FakeStation, FakeTrain, stationStore, trainStore } = makeFakeModels({
      stations: [
        { stationCode: 'ALP', stationName: 'Old Alpha', city: 'Alpha City', state: 'AP' },
        { stationCode: 'BET', stationName: 'Beta', city: 'Beta City', state: 'TS' }
      ],
      trains: [
        {
          trainNumber: '12001',
          trainName: 'Old Train Name',
          isActive: false,
          coachCategories: existingCoachCategories,
          stops: [
            { stationCode: 'ALP', stopOrder: 1, departureTime: '08:00', dayOffset: 0, distanceKm: 0 },
            { stationCode: 'BET', stopOrder: 2, arrivalTime: '10:00', dayOffset: 0, distanceKm: 120 }
          ]
        }
      ]
    });

    const report = await runIdempotentSeed(sampleDataset(), {
      StationModel: FakeStation,
      TrainModel: FakeTrain
    });

    expect(report.stations).toEqual({ inserted: 0, updated: 1, unchanged: 1, failed: 0 });
    expect(report.trains).toEqual({ inserted: 0, updated: 1, unchanged: 0, failed: 0 });

    expect(stationStore.get('ALP')).toEqual({
      stationCode: 'ALP',
      stationName: 'Alpha',
      city: 'Alpha City',
      state: 'AP'
    });
    expect(trainStore.get('12001').trainName).toBe('Alpha Beta Exp');
    expect(trainStore.get('12001').isActive).toBe(false);
    expect(trainStore.get('12001').coachCategories).toEqual(existingCoachCategories);
  });

  test('does not update train when only isActive differs from true', async () => {
    const { FakeStation, FakeTrain, trainStore } = makeFakeModels({
      stations: sampleDataset().stations,
      trains: [{ ...sampleDataset().trains[0], isActive: false }]
    });

    const report = await runIdempotentSeed(sampleDataset(), {
      StationModel: FakeStation,
      TrainModel: FakeTrain
    });

    expect(report.trains).toEqual({ inserted: 0, updated: 0, unchanged: 1, failed: 0 });
    expect(trainStore.get('12001').isActive).toBe(false);
  });

  test('records duplicate/write failures and continues processing remaining documents', async () => {
    const { FakeStation, FakeTrain } = makeFakeModels({
      onStationSave: async (doc) => {
        if (doc.stationCode === 'ALP') {
          const err = new Error('Simulated E11000 duplicate key');
          err.code = 11000;
          throw err;
        }
      },
      onTrainSave: async () => {
        throw new Error('Simulated write timeout');
      }
    });

    const report = await runIdempotentSeed(sampleDataset(), {
      StationModel: FakeStation,
      TrainModel: FakeTrain
    });

    expect(report.stations).toEqual({ inserted: 1, updated: 0, unchanged: 0, failed: 1 });
    expect(report.trains).toEqual({ inserted: 0, updated: 0, unchanged: 0, failed: 1 });
    expect(report.errors).toEqual([
      { collection: 'stations', key: 'ALP', message: 'Simulated E11000 duplicate key' },
      { collection: 'trains', key: '12001', message: 'Simulated write timeout' }
    ]);
  });
});
