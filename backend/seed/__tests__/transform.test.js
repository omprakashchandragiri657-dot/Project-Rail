const {
  UNIQUE_STATIONS_SHEET_NAME,
  EXPECTED_TRAIN_HEADERS,
  excelTimeToHHMM,
  parseTrainTitle,
  transformWorkbook
} = require('../transform');

function makeRow(rowNumber, values) {
  const cells = {};
  values.forEach((v, idx) => {
    if (v !== undefined) {
      cells[idx] = { ref: `C${rowNumber}`, type: '', value: String(v), formula: null };
    }
  });
  return { rowNumber, cells };
}

function makeBaseWorkbook({ stops, title = '12001 Test Exp: Alpha to Beta (daily)', stationRows }) {
  const stations = stationRows || [
    [1, 'Alpha', 'ALP', 'Yes'],
    [2, 'Gamma', 'GAM', 'Yes'],
    [3, 'Beta', 'BET', 'Yes']
  ];

  return {
    filePath: 'synthetic.xlsx',
    sheets: [
      {
        name: '12001',
        rows: [
          makeRow(1, [title]),
          makeRow(3, EXPECTED_TRAIN_HEADERS),
          ...stops.map((s, idx) => makeRow(4 + idx, s))
        ]
      },
      {
        name: UNIQUE_STATIONS_SHEET_NAME,
        rows: [
          makeRow(1, ['Unique stations']),
          makeRow(3, ['S.No', 'Station', 'Code', 'In 12001', 'No. of trains']),
          ...stations.map((r, idx) => makeRow(4 + idx, r))
        ]
      }
    ]
  };
}

describe('transform', () => {
  describe('excelTimeToHHMM', () => {
    test('converts exact Excel day fractions and tolerates tiny float noise', () => {
      expect(excelTimeToHHMM('0')).toMatchObject({ value: '00:00', minutesOfDay: 0, error: null, warning: null });
      expect(excelTimeToHHMM('0.25')).toMatchObject({ value: '06:00', minutesOfDay: 360, error: null });
      expect(excelTimeToHHMM('0.7395833333333334')).toMatchObject({ value: '17:45', minutesOfDay: 1065, error: null, warning: null });
      expect(excelTimeToHHMM('0.2868055555555555')).toMatchObject({ value: '06:53', minutesOfDay: 413, error: null, warning: null });
    });

    test('warns on minor rounding and flags midnight boundary wrap (24:00 -> 00:00)', () => {
      const midnight = excelTimeToHHMM('0.999999');
      expect(midnight.error).toBeNull();
      expect(midnight.value).toBe('00:00');
      expect(midnight.wrappedMidnight).toBe(true);
      expect(midnight.warning).toMatch(/midnight boundary/);

      const minorFloat = excelTimeToHHMM(String(360.05 / 1440));
      expect(minorFloat.error).toBeNull();
      expect(minorFloat.value).toBe('06:00');
      expect(minorFloat.warning).toMatch(/rounded by/);
    });

    test('rejects out-of-range, non-numeric, and excessive sub-minute precision', () => {
      expect(excelTimeToHHMM('1').error).toMatch(/out of range/);
      expect(excelTimeToHHMM('-0.1').error).toMatch(/out of range/);
      expect(excelTimeToHHMM('08:00').error).toMatch(/Invalid Excel time/);
      expect(excelTimeToHHMM('0.5abc').error).toMatch(/Invalid Excel time/);
    });
  });

  test('parses daily and non-daily train titles', () => {
    expect(parseTrainTitle('17281 Gnt Ns Exp: Guntur Jn to Narasapur (daily)')).toEqual({
      trainNumber: '17281',
      trainName: 'Gnt Ns Exp',
      origin: 'Guntur Jn',
      destination: 'Narasapur',
      runDays: 'daily'
    });
    expect(parseTrainTitle('12763 Padmavati Sf Exp: Tirupati to Secunderabad Jn (Mon, Tue, Wed)')).toMatchObject({
      trainNumber: '12763',
      trainName: 'Padmavati Sf Exp',
      runDays: 'Mon, Tue, Wed'
    });
  });

  test('transforms stations and trains with endpoint blank rules and day offset mapping', () => {
    const wb = makeBaseWorkbook({
      stops: [
        [1, 'Alpha', 'ALP', 0, '', '0.9583333333333334', '-', '-', 1], // 23:00 Day 1 -> dayOffset 0
        [2, 'Gamma', 'GAM', 50, '0.020833333333333332', '0.024305555555555556', 5, 2, 2], // 00:30 / 00:35 Day 2 -> dayOffset 1
        [3, 'Beta', 'BET', 100, '0.08333333333333333', '', '-', '-', 2] // 02:00 Day 2 -> dayOffset 1
      ]
    });

    const result = transformWorkbook(wb);
    expect(result.errors).toHaveLength(0);
    expect(result.stations).toEqual([
      { stationCode: 'ALP', stationName: 'Alpha' },
      { stationCode: 'GAM', stationName: 'Gamma' },
      { stationCode: 'BET', stationName: 'Beta' }
    ]);
    expect(result.stations[0]).not.toHaveProperty('city');
    expect(result.stations[0]).not.toHaveProperty('state');

    const train = result.trains[0];
    expect(train).not.toHaveProperty('coachCategories');
    expect(train.stops[0]).not.toHaveProperty('arrivalTime');
    expect(train.stops[0].departureTime).toBe('23:00');
    expect(train.stops[0].dayOffset).toBe(0);
    expect(train.stops[1].arrivalTime).toBe('00:30');
    expect(train.stops[1].departureTime).toBe('00:35');
    expect(train.stops[1].dayOffset).toBe(1);
    expect(train.stops[2].arrivalTime).toBe('02:00');
    expect(train.stops[2]).not.toHaveProperty('departureTime');
    expect(train.stops[2].dayOffset).toBe(1);
  });

  test('reports day-offset discrepancy without silently altering source value', () => {
    const wb = makeBaseWorkbook({
      stops: [
        [1, 'Alpha', 'ALP', 0, '', '0.9583333333333334', '-', '-', 1], // 23:00 Day 1
        [2, 'Beta', 'BET', 100, '0.041666666666666664', '', '-', '-', 1] // 01:00 wrongly marked Day 1
      ]
    });

    const result = transformWorkbook(wb);
    expect(result.errors.some((e) => e.field === 'dayOffset' && /discrepancy/i.test(e.message))).toBe(true);
    // Source value preserved verbatim (Day 1 -> dayOffset 0)
    expect(result.trains[0].stops[1].dayOffset).toBe(0);
  });

  test('enforces both times on single-stop trains and rejects missing intermediate times', () => {
    const singleStop = makeBaseWorkbook({
      stops: [[1, 'Alpha', 'ALP', 0, '', '0.5', '-', '-', 1]]
    });
    expect(transformWorkbook(singleStop).errors.some((e) => e.field === 'arrivalTime')).toBe(true);

    const missingMid = makeBaseWorkbook({
      stops: [
        [1, 'Alpha', 'ALP', 0, '', '0.25', '-', '-', 1],
        [2, 'Gamma', 'GAM', 50, '', '0.3', '-', '-', 1],
        [3, 'Beta', 'BET', 100, '0.4', '', '-', '-', 1]
      ]
    });
    expect(transformWorkbook(missingMid).errors.some((e) => e.field === 'arrivalTime' && e.row === 5)).toBe(true);
  });

  test('does not double-increment day offset on midnight-boundary wrapped arrival', () => {
    const wb = makeBaseWorkbook({
      stops: [
        [1, 'Alpha', 'ALP', 0, '', '0.9930555555555556', '-', '-', 1], // 23:50 Day 1
        [2, 'Gamma', 'GAM', 50, '0.999999', '0.003472222222222222', 5, 0, 2], // 00:00 (wrapped) / 00:05 Day 2
        [3, 'Beta', 'BET', 100, '0.041666666666666664', '', '-', '-', 2] // 01:00 Day 2
      ]
    });

    const result = transformWorkbook(wb);
    expect(result.errors.filter((e) => e.field === 'dayOffset')).toHaveLength(0);
    expect(result.warnings.some((w) => /midnight boundary/.test(w.message))).toBe(true);
    expect(result.trains[0].stops[1].arrivalTime).toBe('00:00');
    expect(result.trains[0].stops[1].dayOffset).toBe(1);
    expect(result.trains[0].stops[2].dayOffset).toBe(1);
  });
});
