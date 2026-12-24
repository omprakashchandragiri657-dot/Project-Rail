const Station = require('../models/Station');
const Train = require('../models/Train');
const { UNIQUE_STATIONS_SHEET_NAME } = require('./transform');

/**
 * Extract readable validation error messages from a Mongoose ValidationError.
 * @param {Error} err
 * @returns {Array<{ field: string, message: string }>}
 */
function extractMongooseErrors(err) {
  if (err && err.errors && typeof err.errors === 'object') {
    return Object.entries(err.errors).map(([field, detail]) => ({
      field,
      message: detail.message || String(detail)
    }));
  }
  return [{ field: 'document', message: err ? err.message : 'Unknown validation error' }];
}

/**
 * Validate complete Station and Train documents, cross-sheet integrity, distances,
 * stop ordering, coach-category absence, and Mongoose schemas before any DB write.
 * @param {ReturnType<import('./transform').transformWorkbook>} transformed
 * @param {{ StationModel?: typeof Station, TrainModel?: typeof Train }} [options]
 * @returns {Promise<{
 *   valid: boolean,
 *   errors: Array<{ sheet: string, row: number | null, field: string, message: string }>,
 *   warnings: Array<{ sheet: string, row: number | null, field: string, message: string }>,
 *   summary: {
 *     stationsValidated: number,
 *     trainsValidated: number,
 *     stopsValidated: number,
 *     stationFailures: number,
 *     trainFailures: number,
 *     errorCount: number,
 *     warningCount: number
 *   }
 * }>}
 */
async function validateDataset(transformed, options = {}) {
  const StationModel = options.StationModel || Station;
  const TrainModel = options.TrainModel || Train;

  const errors = [...(transformed.errors || [])];
  const warnings = [...(transformed.warnings || [])];

  const pushError = (sheet, row, field, message) => {
    errors.push({ sheet, row, field, message });
  };
  const pushWarning = (sheet, row, field, message) => {
    warnings.push({ sheet, row, field, message });
  };

  // 1. Station uniqueness & Mongoose schema validation
  const stationMap = new Map();
  let stationFailures = 0;

  for (const stationDoc of transformed.stations) {
    const code = String(stationDoc.stationCode || '').trim().toUpperCase();
    const rowInfo = transformed.stationRowMap?.get(code);
    const sheetName = rowInfo?.sheet || UNIQUE_STATIONS_SHEET_NAME;
    const rowNum = rowInfo?.rowNumber ?? null;

    if (stationMap.has(code)) {
      pushError(sheetName, rowNum, 'stationCode', `Duplicate station code "${code}"`);
      stationFailures += 1;
      continue;
    }

    if (stationDoc.city !== undefined || stationDoc.state !== undefined) {
      pushWarning(
        sheetName,
        rowNum,
        'station',
        `Station "${code}" includes optional city/state values not expected from workbook`
      );
    }

    try {
      const modelDoc = new StationModel(stationDoc);
      await modelDoc.validate();
      stationMap.set(code, stationDoc);
    } catch (err) {
      stationFailures += 1;
      for (const detail of extractMongooseErrors(err)) {
        pushError(sheetName, rowNum, detail.field, `Station "${code}": ${detail.message}`);
      }
    }
  }

  // 2. Train uniqueness, referential integrity, distances, stopOrder, Mongoose validation
  const seenTrainNumbers = new Set();
  const observedMembership = new Map();
  let trainFailures = 0;
  let stopsValidated = 0;

  for (const trainDoc of transformed.trains) {
    const trainNumber = String(trainDoc.trainNumber || '').trim();
    const meta = transformed.trainRowMap?.get(trainNumber);
    const sheetName = meta?.sheet || trainNumber || 'unknown';
    let trainHasError = false;

    if (seenTrainNumbers.has(trainNumber)) {
      pushError(sheetName, 1, 'trainNumber', `Duplicate train number "${trainNumber}"`);
      trainHasError = true;
    } else {
      seenTrainNumbers.add(trainNumber);
    }

    if (Array.isArray(trainDoc.coachCategories) && trainDoc.coachCategories.length > 0) {
      pushError(
        sheetName,
        1,
        'coachCategories',
        `Train "${trainNumber}" must not include unverified coachCategories`
      );
      trainHasError = true;
    }

    if (!Array.isArray(trainDoc.stops) || trainDoc.stops.length === 0) {
      pushError(sheetName, 4, 'stops', `Train "${trainNumber}" has no stops`);
      trainHasError = true;
    } else {
      const seenOrders = new Set();
      let prevDistance = -1;

      for (let i = 0; i < trainDoc.stops.length; i++) {
        const stop = trainDoc.stops[i];
        const rowNum = stop._rowNumber ?? meta?.stopRows?.[i] ?? null;
        stopsValidated += 1;

        // Unique contiguous stopOrder check (pre('save') hook does not run during validate() alone)
        if (!Number.isInteger(stop.stopOrder) || stop.stopOrder < 1) {
          pushError(sheetName, rowNum, 'stopOrder', `Invalid stopOrder "${stop.stopOrder}"`);
          trainHasError = true;
        } else if (seenOrders.has(stop.stopOrder)) {
          pushError(sheetName, rowNum, 'stopOrder', `Duplicate stopOrder ${stop.stopOrder} in train "${trainNumber}"`);
          trainHasError = true;
        } else {
          seenOrders.add(stop.stopOrder);
          if (stop.stopOrder !== i + 1) {
            pushWarning(
              sheetName,
              rowNum,
              'stopOrder',
              `Non-contiguous stopOrder ${stop.stopOrder} (expected ${i + 1}) in train "${trainNumber}"`
            );
          }
        }

        // Cross-reference stationCode against validated station dataset
        const code = String(stop.stationCode || '').trim().toUpperCase();
        if (!stationMap.has(code)) {
          pushError(
            sheetName,
            rowNum,
            'stops.stationCode',
            `Unresolved station reference "${code}" in train "${trainNumber}" (not found in validated stations)`
          );
          trainHasError = true;
        } else {
          const expectedName = stationMap.get(code).stationName;
          const sourceName = stop._sourceStationName;
          if (sourceName !== undefined && sourceName !== expectedName) {
            pushError(
              sheetName,
              rowNum,
              'stops.stationName',
              `Station name conflict for "${code}": train sheet has "${sourceName}" vs Unique Stations "${expectedName}"`
            );
            trainHasError = true;
          }

          if (!observedMembership.has(code)) {
            observedMembership.set(code, new Set());
          }
          observedMembership.get(code).add(trainNumber);
        }

        // Distance validation: finite, non-negative, monotonic
        if (typeof stop.distanceKm !== 'number' || !Number.isFinite(stop.distanceKm)) {
          pushError(
            sheetName,
            rowNum,
            'stops.distanceKm',
            `Invalid/non-finite distance at stop ${stop.stopOrder} (${code})`
          );
          trainHasError = true;
        } else if (stop.distanceKm < 0) {
          pushError(
            sheetName,
            rowNum,
            'stops.distanceKm',
            `Negative distance (${stop.distanceKm} km) at stop ${stop.stopOrder} (${code})`
          );
          trainHasError = true;
        } else {
          if (i === 0 && stop.distanceKm !== 0) {
            pushWarning(
              sheetName,
              rowNum,
              'stops.distanceKm',
              `Origin stop ${code} has non-zero distance ${stop.distanceKm} km`
            );
          }
          if (i > 0 && stop.distanceKm < prevDistance) {
            pushError(
              sheetName,
              rowNum,
              'stops.distanceKm',
              `Decreasing distance (${prevDistance} -> ${stop.distanceKm} km) at stop ${stop.stopOrder} (${code})`
            );
            trainHasError = true;
          } else if (i > 0 && stop.distanceKm === prevDistance) {
            pushWarning(
              sheetName,
              rowNum,
              'stops.distanceKm',
              `Equal consecutive distance (${stop.distanceKm} km) at stop ${stop.stopOrder} (${code})`
            );
          }
          prevDistance = stop.distanceKm;
        }
      }
    }

    // Complete Mongoose model validation (includes endpoint arrival/departure rules & regexes)
    try {
      const modelDoc = new TrainModel(trainDoc);
      await modelDoc.validate();
    } catch (err) {
      trainHasError = true;
      for (const detail of extractMongooseErrors(err)) {
        pushError(sheetName, null, detail.field, `Train "${trainNumber}": ${detail.message}`);
      }
    }

    if (trainHasError) {
      trainFailures += 1;
    }
  }

  // 3. Verify Unique Stations membership matrix matches observed train stops
  if (transformed.stationMembership && transformed.stationMembership.size > 0) {
    for (const [code, declaredTrains] of transformed.stationMembership.entries()) {
      const actualTrains = observedMembership.get(code) || new Set();
      const rowInfo = transformed.stationRowMap?.get(code);
      const rowNum = rowInfo?.rowNumber ?? null;

      for (const tNum of declaredTrains) {
        if (!actualTrains.has(tNum)) {
          pushError(
            UNIQUE_STATIONS_SHEET_NAME,
            rowNum,
            'membership',
            `Station "${code}" is marked Yes for train "${tNum}" in Unique Stations but is absent from that train sheet`
          );
        }
      }
      for (const tNum of actualTrains) {
        if (!declaredTrains.has(tNum)) {
          pushError(
            UNIQUE_STATIONS_SHEET_NAME,
            rowNum,
            'membership',
            `Station "${code}" appears in train "${tNum}" but is not marked Yes in Unique Stations`
          );
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    summary: {
      stationsValidated: stationMap.size,
      trainsValidated: transformed.trains.length - trainFailures,
      stopsValidated,
      stationFailures,
      trainFailures,
      errorCount: errors.length,
      warningCount: warnings.length
    }
  };
}

module.exports = {
  validateDataset,
  extractMongooseErrors
};
