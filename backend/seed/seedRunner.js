const Station = require('../models/Station');
const Train = require('../models/Train');

/**
 * Normalize a stop object for deterministic equality comparison.
 * Strips Mongoose subdocument _id and undefined properties.
 * @param {object} stop
 * @returns {object}
 */
function normalizeStop(stop) {
  return {
    stationCode: stop.stationCode,
    stopOrder: stop.stopOrder,
    arrivalTime: stop.arrivalTime ?? null,
    departureTime: stop.departureTime ?? null,
    dayOffset: stop.dayOffset ?? 0,
    distanceKm: stop.distanceKm ?? 0
  };
}

/**
 * Return true if two stop arrays match identically when sorted by stopOrder.
 * @param {Array<object>} a
 * @param {Array<object>} b
 * @returns {boolean}
 */
function stopsAreEqual(a, b) {
  const arrA = [...(a || [])].sort((x, y) => x.stopOrder - y.stopOrder).map(normalizeStop);
  const arrB = [...(b || [])].sort((x, y) => x.stopOrder - y.stopOrder).map(normalizeStop);
  return JSON.stringify(arrA) === JSON.stringify(arrB);
}

/**
 * Idempotently upsert validated Stations and Trains into MongoDB.
 * IMPORTANT: Only call this after validateDataset() reports valid === true
 * and an explicit DB write authorization has been granted.
 *
 * Preserves existing Station city/state and existing Train coachCategories.
 * Reports inserted, updated, unchanged, and failed counts separately.
 *
 * @param {{ stations: Array<object>, trains: Array<object> }} dataset
 * @param {{ StationModel?: typeof Station, TrainModel?: typeof Train }} [options]
 * @returns {Promise<{
 *   stations: { inserted: number, updated: number, unchanged: number, failed: number },
 *   trains: { inserted: number, updated: number, unchanged: number, failed: number },
 *   errors: Array<{ collection: string, key: string, message: string }>
 * }>}
 */
async function runIdempotentSeed(dataset, options = {}) {
  const StationModel = options.StationModel || Station;
  const TrainModel = options.TrainModel || Train;

  const report = {
    stations: { inserted: 0, updated: 0, unchanged: 0, failed: 0 },
    trains: { inserted: 0, updated: 0, unchanged: 0, failed: 0 },
    errors: []
  };

  // Ensure unique indexes are initialized before writing to potentially empty collections
  await Promise.all([
    typeof StationModel.init === 'function' ? StationModel.init() : Promise.resolve(),
    typeof TrainModel.init === 'function' ? TrainModel.init() : Promise.resolve()
  ]);

  // Upsert stations first so references are present before trains
  for (const stationDoc of dataset.stations) {
    try {
      const existing = await StationModel.findOne({ stationCode: stationDoc.stationCode }).lean();
      if (!existing) {
        await new StationModel(stationDoc).save();
        report.stations.inserted += 1;
        continue;
      }

      if (existing.stationName === stationDoc.stationName) {
        report.stations.unchanged += 1;
        continue;
      }

      await StationModel.findOneAndUpdate(
        { stationCode: stationDoc.stationCode },
        { $set: { stationName: stationDoc.stationName } },
        { new: true, runValidators: true }
      );
      report.stations.updated += 1;
    } catch (err) {
      report.stations.failed += 1;
      report.errors.push({
        collection: 'stations',
        key: stationDoc.stationCode,
        message: err.message
      });
    }
  }

  // Upsert trains using document .save() so both schema validators and pre('save') hooks execute
  for (const trainDoc of dataset.trains) {
    try {
      const existing = await TrainModel.findOne({ trainNumber: trainDoc.trainNumber });
      if (!existing) {
        await new TrainModel(trainDoc).save();
        report.trains.inserted += 1;
        continue;
      }

      const nameSame = existing.trainName === trainDoc.trainName;
      const stopsSame = stopsAreEqual(existing.stops, trainDoc.stops);

      if (nameSame && stopsSame) {
        report.trains.unchanged += 1;
        continue;
      }

      existing.set({
        trainName: trainDoc.trainName,
        stops: trainDoc.stops
        // isActive and coachCategories intentionally untouched so admin changes are preserved
      });
      await existing.save();
      report.trains.updated += 1;
    } catch (err) {
      report.trains.failed += 1;
      report.errors.push({
        collection: 'trains',
        key: trainDoc.trainNumber,
        message: err.message
      });
    }
  }

  return report;
}

module.exports = {
  normalizeStop,
  stopsAreEqual,
  runIdempotentSeed
};
