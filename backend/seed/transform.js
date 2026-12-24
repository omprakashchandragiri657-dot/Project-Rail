const UNIQUE_STATIONS_SHEET_NAME = 'Unique Stations';

const EXPECTED_TRAIN_HEADERS = [
  'S.No',
  'Station',
  'Code',
  'Distance (km)',
  'Arrival',
  'Departure',
  'Halt (min)',
  'Avg Delay (min)',
  'Day'
];

const TITLE_PATTERN = /^(\d+)\s+([^:]+):\s*(.+?)\s+to\s+(.+?)\s*\(([^)]+)\)$/;
const STRICT_NUMBER_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const FLOAT_WARN_MINUTES = 0.01;
const FLOAT_ERROR_MINUTES = 0.5;

/**
 * Safely read and trim a cell's string value.
 * @param {object} row
 * @param {number} colIndex
 * @returns {string}
 */
function getCellText(row, colIndex) {
  if (!row || !row.cells || !row.cells[colIndex]) return '';
  return String(row.cells[colIndex].value ?? '').trim();
}

/**
 * Parse a strict finite number string without permissive parseFloat prefixes.
 * @param {string} raw
 * @returns {number | null}
 */
function parseStrictNumber(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || !STRICT_NUMBER_PATTERN.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

/**
 * Format integer minutes in [0, 1439] as zero-padded HH:MM.
 * @param {number} totalMinutes
 * @returns {string}
 */
function formatMinutesHHMM(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/**
 * Convert an Excel day-fraction time value to HH:MM with precision and midnight boundary checks.
 * Returns { value, minutesOfDay, wrappedMidnight, warning, error }.
 * @param {string} raw
 * @returns {{ value: string | null, minutesOfDay: number | null, wrappedMidnight: boolean, warning: string | null, error: string | null }}
 */
function excelTimeToHHMM(raw) {
  const num = parseStrictNumber(raw);
  if (num === null) {
    return {
      value: null,
      minutesOfDay: null,
      wrappedMidnight: false,
      warning: null,
      error: `Invalid Excel time value "${raw}" (expected numeric fraction of a day in [0, 1))`
    };
  }
  if (num < 0 || num >= 1) {
    return {
      value: null,
      minutesOfDay: null,
      wrappedMidnight: false,
      warning: null,
      error: `Excel time value "${raw}" is out of range [0, 1)`
    };
  }

  const minutesFloat = num * 1440;
  const roundedMinutes = Math.round(minutesFloat);
  const deviation = Math.abs(minutesFloat - roundedMinutes);

  if (deviation > FLOAT_ERROR_MINUTES) {
    return {
      value: null,
      minutesOfDay: null,
      wrappedMidnight: false,
      warning: null,
      error: `Excel time value "${raw}" has excessive sub-minute precision (deviation ${deviation.toFixed(4)} min)`
    };
  }

  let warning = null;
  if (deviation > FLOAT_WARN_MINUTES) {
    warning = `Excel time value "${raw}" rounded by ${deviation.toFixed(4)} min to nearest minute`;
  }

  const wrappedMidnight = roundedMinutes === 1440;
  const minutesOfDay = wrappedMidnight ? 0 : roundedMinutes;
  const value = formatMinutesHHMM(minutesOfDay);

  if (wrappedMidnight) {
    const boundaryMsg = `Excel time value "${raw}" rounded to midnight boundary 24:00 -> 00:00`;
    warning = warning ? `${warning}; ${boundaryMsg}` : boundaryMsg;
  }

  return { value, minutesOfDay, wrappedMidnight, warning, error: null };
}

/**
 * Parse the title row of a train worksheet.
 * @param {string} title
 * @returns {{ trainNumber: string, trainName: string, origin: string, destination: string, runDays: string } | null}
 */
function parseTrainTitle(title) {
  const trimmed = String(title || '').trim();
  const match = trimmed.match(TITLE_PATTERN);
  if (!match) return null;
  return {
    trainNumber: match[1].trim(),
    trainName: match[2].trim(),
    origin: match[3].trim(),
    destination: match[4].trim(),
    runDays: match[5].trim()
  };
}

/**
 * Transform parsed workbook data into candidate Station and Train documents
 * without mutating or inventing source values.
 * @param {{ filePath: string, sheets: Array<{ name: string, rows: Array }> }} workbook
 * @returns {{
 *   stations: Array<{ stationCode: string, stationName: string }>,
 *   trains: Array<{ trainNumber: string, trainName: string, stops: Array, isActive: boolean }>,
 *   stationMembership: Map<string, Set<string>>,
 *   trainMeta: Array<{ sheet: string, trainNumber: string, trainName: string, origin: string, destination: string, runDays: string, stopCount: number }>,
 *   stationRowMap: Map<string, { sheet: string, rowNumber: number }>,
 *   trainRowMap: Map<string, { sheet: string, stopRows: number[] }>,
 *   warnings: Array<{ sheet: string, row: number | null, field: string, message: string }>,
 *   errors: Array<{ sheet: string, row: number | null, field: string, message: string }>,
 *   stats: { totalSheets: number, trainSheets: number, stationsParsed: number, trainsParsed: number, stopsParsed: number, nonDailyTrains: number }
 * }}
 */
function transformWorkbook(workbook) {
  const errors = [];
  const warnings = [];

  if (!workbook || !Array.isArray(workbook.sheets)) {
    throw new Error('Workbook object with a sheets array is required');
  }

  const pushError = (sheet, row, field, message) => {
    errors.push({ sheet, row, field, message });
  };
  const pushWarning = (sheet, row, field, message) => {
    warnings.push({ sheet, row, field, message });
  };

  const uniqueSheet = workbook.sheets.find((s) => s.name === UNIQUE_STATIONS_SHEET_NAME);
  const trainSheets = workbook.sheets.filter((s) => s.name !== UNIQUE_STATIONS_SHEET_NAME);

  const stations = [];
  const stationMembership = new Map();
  const stationRowMap = new Map();

  if (!uniqueSheet) {
    pushError(UNIQUE_STATIONS_SHEET_NAME, null, 'sheet', `Missing required "${UNIQUE_STATIONS_SHEET_NAME}" worksheet`);
  } else {
    const headerRow = uniqueSheet.rows.find((r) => r.rowNumber === 3);
    const membershipTrainCols = [];
    if (!headerRow) {
      pushError(UNIQUE_STATIONS_SHEET_NAME, 3, 'header', 'Missing header row at row 3');
    } else {
      const colA = getCellText(headerRow, 0);
      const colB = getCellText(headerRow, 1);
      const colC = getCellText(headerRow, 2);
      if (colA !== 'S.No' || colB !== 'Station' || colC !== 'Code') {
        pushError(
          UNIQUE_STATIONS_SHEET_NAME,
          3,
          'header',
          `Unexpected header columns: got [${colA}, ${colB}, ${colC}], expected [S.No, Station, Code]`
        );
      }

      const colIndices = Object.keys(headerRow.cells).map(Number).sort((a, b) => a - b);
      for (const ci of colIndices) {
        if (ci < 3) continue;
        const label = getCellText(headerRow, ci);
        const m = label.match(/^In\s+(\d+)$/i);
        if (m) {
          membershipTrainCols.push({ colIndex: ci, trainNumber: m[1] });
        }
      }
    }

    for (const row of uniqueSheet.rows) {
      if (row.rowNumber < 4) continue;
      const snoText = getCellText(row, 0);
      if (!/^\d+$/.test(snoText)) continue;

      const stationName = getCellText(row, 1);
      const stationCode = getCellText(row, 2).toUpperCase();

      if (!stationCode) {
        pushError(UNIQUE_STATIONS_SHEET_NAME, row.rowNumber, 'stationCode', 'Missing station code');
        continue;
      }
      if (!stationName) {
        pushError(UNIQUE_STATIONS_SHEET_NAME, row.rowNumber, 'stationName', `Missing station name for "${stationCode}"`);
      }

      stations.push({ stationCode, stationName });
      if (!stationRowMap.has(stationCode)) {
        stationRowMap.set(stationCode, { sheet: UNIQUE_STATIONS_SHEET_NAME, rowNumber: row.rowNumber });
      }

      const memberSet = new Set();
      for (const { colIndex, trainNumber } of membershipTrainCols) {
        const val = getCellText(row, colIndex).toLowerCase();
        if (val === 'yes') {
          memberSet.add(trainNumber);
        }
      }
      stationMembership.set(stationCode, memberSet);
    }
  }

  const trains = [];
  const trainMeta = [];
  const trainRowMap = new Map();
  let stopsParsed = 0;

  for (const sheet of trainSheets) {
    const titleRow = sheet.rows.find((r) => r.rowNumber === 1);
    const titleText = titleRow ? getCellText(titleRow, 0) : '';
    const parsedTitle = parseTrainTitle(titleText);

    if (!parsedTitle) {
      pushError(sheet.name, 1, 'title', `Unable to parse train title row: "${titleText}"`);
      continue;
    }

    if (sheet.name !== parsedTitle.trainNumber) {
      pushWarning(
        sheet.name,
        1,
        'trainNumber',
        `Sheet name "${sheet.name}" differs from title train number "${parsedTitle.trainNumber}"`
      );
    }

    const headerRow = sheet.rows.find((r) => r.rowNumber === 3);
    if (!headerRow) {
      pushError(sheet.name, 3, 'header', 'Missing header row at row 3');
      continue;
    }

    const actualHeaders = EXPECTED_TRAIN_HEADERS.map((_, idx) => getCellText(headerRow, idx));
    const headerMatches = EXPECTED_TRAIN_HEADERS.every((expected, idx) => actualHeaders[idx] === expected);
    if (!headerMatches) {
      pushError(
        sheet.name,
        3,
        'header',
        `Header mismatch: got [${actualHeaders.join(', ')}], expected [${EXPECTED_TRAIN_HEADERS.join(', ')}]`
      );
    }

    const stopRows = sheet.rows.filter(
      (r) => r.rowNumber >= 4 && /^\d+$/.test(getCellText(r, 0))
    );

    if (stopRows.length === 0) {
      pushError(sheet.name, 4, 'stops', 'Train worksheet contains no stop rows');
      continue;
    }

    const stops = [];
    const rowNumbers = [];
    const isSingleStop = stopRows.length === 1;

    // Track sequential day calculation based on time wrap-arounds
    let prevMinutes = null;
    let calcDay = 1;

    for (let i = 0; i < stopRows.length; i++) {
      const row = stopRows[i];
      const isOrigin = i === 0;
      const isTerminal = i === stopRows.length - 1;
      rowNumbers.push(row.rowNumber);

      const stopOrder = parseInt(getCellText(row, 0), 10);
      const stationNameRaw = getCellText(row, 1);
      const stationCode = getCellText(row, 2).toUpperCase();
      const distanceRaw = getCellText(row, 3);
      const arrivalRaw = getCellText(row, 4);
      const departureRaw = getCellText(row, 5);
      const dayRaw = getCellText(row, 8);

      // Parse distance strictly without clamping or fabricating values
      const distanceKm = parseStrictNumber(distanceRaw);
      if (distanceKm === null) {
        pushError(
          sheet.name,
          row.rowNumber,
          'distanceKm',
          `Invalid distance value "${distanceRaw}" at stop ${stopOrder} (${stationCode})`
        );
      }

      // Parse day offset (Day 1 -> dayOffset 0, Day 2 -> dayOffset 1)
      let wbDay = null;
      let dayOffset;
      if (/^\d+$/.test(dayRaw)) {
        wbDay = parseInt(dayRaw, 10);
        if (wbDay < 1) {
          pushError(sheet.name, row.rowNumber, 'dayOffset', `Day value "${dayRaw}" must be >= 1`);
        } else {
          dayOffset = wbDay - 1;
        }
      } else {
        pushError(
          sheet.name,
          row.rowNumber,
          'dayOffset',
          `Invalid day value "${dayRaw}" at stop ${stopOrder} (${stationCode})`
        );
      }

      // Parse arrival time per endpoint rules
      let arrivalTime;
      let arrivalMinutes = null;
      let arrivalWrapped = false;
      const arrivalRequired = !isOrigin || isSingleStop;
      if (arrivalRaw === '') {
        if (arrivalRequired) {
          pushError(
            sheet.name,
            row.rowNumber,
            'arrivalTime',
            `Missing required arrival time at stop ${stopOrder} (${stationCode})`
          );
        }
      } else {
        const parsed = excelTimeToHHMM(arrivalRaw);
        if (parsed.error) {
          pushError(sheet.name, row.rowNumber, 'arrivalTime', parsed.error);
        } else {
          if (parsed.warning) {
            pushWarning(sheet.name, row.rowNumber, 'arrivalTime', parsed.warning);
          }
          arrivalTime = parsed.value;
          arrivalMinutes = parsed.minutesOfDay;
          arrivalWrapped = parsed.wrappedMidnight;
        }
      }

      // Parse departure time per endpoint rules
      let departureTime;
      let departureMinutes = null;
      let departureWrapped = false;
      const departureRequired = !isTerminal || isSingleStop;
      if (departureRaw === '') {
        if (departureRequired) {
          pushError(
            sheet.name,
            row.rowNumber,
            'departureTime',
            `Missing required departure time at stop ${stopOrder} (${stationCode})`
          );
        }
      } else {
        const parsed = excelTimeToHHMM(departureRaw);
        if (parsed.error) {
          pushError(sheet.name, row.rowNumber, 'departureTime', parsed.error);
        } else {
          if (parsed.warning) {
            pushWarning(sheet.name, row.rowNumber, 'departureTime', parsed.warning);
          }
          departureTime = parsed.value;
          departureMinutes = parsed.minutesOfDay;
          departureWrapped = parsed.wrappedMidnight;
        }
      }

      // Compare calculated day offset with workbook day value (report discrepancies, do not alter)
      if (arrivalMinutes !== null) {
        if (arrivalWrapped || (prevMinutes !== null && arrivalMinutes < prevMinutes)) {
          calcDay += 1;
        }
        prevMinutes = arrivalMinutes;
        if (wbDay !== null && wbDay >= 1 && wbDay !== calcDay) {
          pushError(
            sheet.name,
            row.rowNumber,
            'dayOffset',
            `Day offset discrepancy at stop ${stopOrder} (${stationCode}) arrival ${arrivalTime}: workbook Day=${wbDay} (dayOffset=${wbDay - 1}) vs calculated Day=${calcDay} (dayOffset=${calcDay - 1})`
          );
        }
      }

      if (departureMinutes !== null) {
        if ((departureWrapped && !arrivalWrapped) || (prevMinutes !== null && departureMinutes < prevMinutes)) {
          calcDay += 1;
        }
        prevMinutes = departureMinutes;
        if (wbDay !== null && wbDay >= 1 && wbDay !== calcDay) {
          pushError(
            sheet.name,
            row.rowNumber,
            'dayOffset',
            `Day offset discrepancy at stop ${stopOrder} (${stationCode}) departure ${departureTime}: workbook Day=${wbDay} (dayOffset=${wbDay - 1}) vs calculated Day=${calcDay} (dayOffset=${calcDay - 1})`
          );
        }
      }

      const stopDoc = {
        stationCode,
        stopOrder,
        ...(arrivalTime !== undefined ? { arrivalTime } : {}),
        ...(departureTime !== undefined ? { departureTime } : {}),
        ...(dayOffset !== undefined ? { dayOffset } : {}),
        distanceKm: distanceKm !== null ? distanceKm : NaN
      };

      // Attach non-enumerable source metadata for cross-validation without polluting the document
      Object.defineProperty(stopDoc, '_sourceStationName', { value: stationNameRaw, enumerable: false });
      Object.defineProperty(stopDoc, '_rowNumber', { value: row.rowNumber, enumerable: false });

      stops.push(stopDoc);
      stopsParsed += 1;
    }

    const trainDoc = {
      trainNumber: parsedTitle.trainNumber,
      trainName: parsedTitle.trainName,
      stops,
      isActive: true
      // coachCategories intentionally omitted (unverified in workbook)
    };

    trains.push(trainDoc);
    trainRowMap.set(parsedTitle.trainNumber, { sheet: sheet.name, stopRows: rowNumbers });
    trainMeta.push({
      sheet: sheet.name,
      trainNumber: parsedTitle.trainNumber,
      trainName: parsedTitle.trainName,
      origin: parsedTitle.origin,
      destination: parsedTitle.destination,
      runDays: parsedTitle.runDays,
      stopCount: stops.length
    });
  }

  const nonDailyTrains = trainMeta.filter((m) => m.runDays.toLowerCase() !== 'daily').length;

  return {
    stations,
    trains,
    stationMembership,
    trainMeta,
    stationRowMap,
    trainRowMap,
    warnings,
    errors,
    stats: {
      totalSheets: workbook.sheets.length,
      trainSheets: trainSheets.length,
      stationsParsed: stations.length,
      trainsParsed: trains.length,
      stopsParsed,
      nonDailyTrains
    }
  };
}

module.exports = {
  UNIQUE_STATIONS_SHEET_NAME,
  EXPECTED_TRAIN_HEADERS,
  FLOAT_WARN_MINUTES,
  FLOAT_ERROR_MINUTES,
  parseStrictNumber,
  formatMinutesHHMM,
  excelTimeToHHMM,
  parseTrainTitle,
  transformWorkbook
};
