const Station = require('../../models/Station');
const Train = require('../../models/Train');

describe('Station model validation', () => {
  it('allows city and state to be omitted', async () => {
    const station = new Station({
      stationCode: 'GNT',
      stationName: 'Guntur Junction'
    });

    await expect(station.validate()).resolves.toBeUndefined();
  });

  it.each([
    ['stationCode', { stationName: 'Guntur Junction' }],
    ['stationName', { stationCode: 'GNT' }]
  ])('continues to require %s', async (field, stationFields) => {
    const station = new Station(stationFields);
    const error = await station.validate().catch(validationError => validationError);

    expect(error.errors[field]).toBeDefined();
  });
});

describe('Train stop-time validation', () => {
  const createTrain = stops =>
    new Train({
      trainNumber: '12001',
      trainName: 'Validation Express',
      stops
    });

  const validateAndGetError = train =>
    train.validate().catch(validationError => validationError);

  it('allows an origin arrival and terminal departure to be omitted', async () => {
    const train = createTrain([
      { stationCode: 'AAA', stopOrder: 1, departureTime: '08:00' },
      { stationCode: 'BBB', stopOrder: 2, arrivalTime: '09:00' }
    ]);

    await expect(train.validate()).resolves.toBeUndefined();
  });

  it('requires departure time at the origin', async () => {
    const train = createTrain([
      { stationCode: 'AAA', stopOrder: 1 },
      { stationCode: 'BBB', stopOrder: 2, arrivalTime: '09:00' }
    ]);

    const error = await validateAndGetError(train);

    expect(error.errors['stops.0.departureTime']).toBeDefined();
  });

  it('requires arrival time at the terminal', async () => {
    const train = createTrain([
      { stationCode: 'AAA', stopOrder: 1, departureTime: '08:00' },
      { stationCode: 'BBB', stopOrder: 2 }
    ]);

    const error = await validateAndGetError(train);

    expect(error.errors['stops.1.arrivalTime']).toBeDefined();
  });

  it('requires both times at intermediate stops', async () => {
    const train = createTrain([
      { stationCode: 'AAA', stopOrder: 1, departureTime: '08:00' },
      { stationCode: 'BBB', stopOrder: 2 },
      { stationCode: 'CCC', stopOrder: 3, arrivalTime: '10:00' }
    ]);

    const error = await validateAndGetError(train);

    expect(error.errors['stops.1.arrivalTime']).toBeDefined();
    expect(error.errors['stops.1.departureTime']).toBeDefined();
  });

  it('requires both times when a train has a single stop', async () => {
    const train = createTrain([
      { stationCode: 'AAA', stopOrder: 1 }
    ]);

    const error = await validateAndGetError(train);

    expect(error.errors['stops.0.arrivalTime']).toBeDefined();
    expect(error.errors['stops.0.departureTime']).toBeDefined();
  });

  it('accepts a single stop with both times', async () => {
    const train = createTrain([
      {
        stationCode: 'AAA',
        stopOrder: 1,
        arrivalTime: '07:55',
        departureTime: '08:00'
      }
    ]);

    await expect(train.validate()).resolves.toBeUndefined();
  });
});
