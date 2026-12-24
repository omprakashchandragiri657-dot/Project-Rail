const { validateDataset } = require('../validate');
const { UNIQUE_STATIONS_SHEET_NAME } = require('../transform');

function makeValidTransformed() {
  return {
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
    ],
    stationMembership: new Map([
      ['ALP', new Set(['12001'])],
      ['BET', new Set(['12001'])]
    ]),
    stationRowMap: new Map([
      ['ALP', { sheet: UNIQUE_STATIONS_SHEET_NAME, rowNumber: 4 }],
      ['BET', { sheet: UNIQUE_STATIONS_SHEET_NAME, rowNumber: 5 }]
    ]),
    trainRowMap: new Map([
      ['12001', { sheet: '12001', stopRows: [4, 5] }]
    ]),
    errors: [],
    warnings: []
  };
}

describe('validateDataset', () => {
  test('passes a valid dataset through Mongoose Station and Train validation', async () => {
    const result = await validateDataset(makeValidTransformed());
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.summary.stationsValidated).toBe(2);
    expect(result.summary.trainsValidated).toBe(1);
    expect(result.summary.stopsValidated).toBe(2);
  });

  test('rejects unresolved station references in train stops', async () => {
    const data = makeValidTransformed();
    data.trains[0].stops[1].stationCode = 'ZZZ';
    const result = await validateDataset(data);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.field === 'stops.stationCode' && /ZZZ/.test(e.message))).toBe(true);
  });

  test('rejects negative and decreasing distances', async () => {
    const negData = makeValidTransformed();
    negData.trains[0].stops[1].distanceKm = -10;
    const negRes = await validateDataset(negData);
    expect(negRes.valid).toBe(false);
    expect(negRes.errors.some((e) => /Negative distance/.test(e.message))).toBe(true);

    const decData = makeValidTransformed();
    decData.trains[0].stops[0].distanceKm = 50;
    decData.trains[0].stops[1].distanceKm = 20;
    const decRes = await validateDataset(decData);
    expect(decRes.valid).toBe(false);
    expect(decRes.errors.some((e) => /Decreasing distance/.test(e.message))).toBe(true);
  });

  test('rejects duplicate stopOrder values (pre-save rule)', async () => {
    const data = makeValidTransformed();
    data.trains[0].stops[1].stopOrder = 1;
    const result = await validateDataset(data);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.field === 'stopOrder' && /Duplicate stopOrder/.test(e.message))).toBe(true);
  });

  test('rejects trains that include unverified coachCategories', async () => {
    const data = makeValidTransformed();
    data.trains[0].coachCategories = [
      { name: 'SL', seatCount: 10, racLimit: 0, reservationCharge: 20, ratePerKm: 0.5 }
    ];
    const result = await validateDataset(data);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.field === 'coachCategories')).toBe(true);
  });

  test('rejects membership matrix mismatches between Unique Stations and train sheets', async () => {
    const data = makeValidTransformed();
    data.stationMembership.set('BET', new Set());
    const result = await validateDataset(data);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.field === 'membership')).toBe(true);
  });

  test('enforces single-stop Mongoose endpoint validation (both arrival and departure required)', async () => {
    const data = makeValidTransformed();
    data.trains[0].stops = [
      { stationCode: 'ALP', stopOrder: 1, departureTime: '08:00', dayOffset: 0, distanceKm: 0 }
    ];
    data.stationMembership.set('BET', new Set());
    const result = await validateDataset(data);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => /Arrival time is required/.test(e.message))).toBe(true);
  });
});
