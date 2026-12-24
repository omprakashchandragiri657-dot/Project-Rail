const path = require('path');
const mongoose = require('mongoose');
const { readWorkbook } = require('./xlsxReader');
const { transformWorkbook } = require('./transform');
const { validateDataset } = require('./validate');
const { runIdempotentSeed } = require('./seedRunner');
const { loadEnv } = require('../config/env');
const connectDB = require('../config/db');

const DEFAULT_WORKBOOK_PATH =
  process.env.SEED_WORKBOOK_PATH || 'C:\\Users\\user\\Documents\\Train_Schedules_32_Trains.xlsx';

/**
 * Parse CLI arguments for the seed script.
 * Default mode is dry-run; --apply must be passed explicitly for database writes.
 * @param {string[]} argv
 * @returns {{ filePath: string, apply: boolean, dryRun: boolean, showSamples: boolean }}
 */
function parseArgs(argv) {
  let filePath = DEFAULT_WORKBOOK_PATH;
  let apply = false;
  let dryRun = false;
  let showSamples = true;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--file' && i + 1 < argv.length) {
      filePath = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--file=')) {
      filePath = arg.slice('--file='.length);
    } else if (arg === '--apply') {
      apply = true;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--no-samples') {
      showSamples = false;
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  if (apply && dryRun) {
    throw new Error('Cannot pass both --apply and --dry-run');
  }

  return {
    filePath: path.resolve(filePath),
    apply,
    dryRun: !apply,
    showSamples
  };
}

/**
 * Format and print a dry-run verification report without connecting to MongoDB.
 */
function printReport({ filePath, transformed, validation, mode, showSamples }) {
  console.log('=== RailReserve Excel Seed Report ===');
  console.log(`Mode: ${mode}`);
  console.log(`Workbook: ${filePath}`);
  console.log('');
  console.log('Parsed Counts:');
  console.log(`  Total worksheets:   ${transformed.stats.totalSheets}`);
  console.log(`  Train worksheets:   ${transformed.stats.trainSheets}`);
  console.log(`  Stations parsed:    ${transformed.stats.stationsParsed}`);
  console.log(`  Trains parsed:      ${transformed.stats.trainsParsed}`);
  console.log(`  Route stops parsed: ${transformed.stats.stopsParsed}`);
  console.log(`  Non-daily trains:   ${transformed.stats.nonDailyTrains} (runDays not persisted in Train schema)`);
  console.log('');
  console.log('Validation Summary:');
  console.log(`  Stations validated: ${validation.summary.stationsValidated} (failed: ${validation.summary.stationFailures})`);
  console.log(`  Trains validated:   ${validation.summary.trainsValidated} (failed: ${validation.summary.trainFailures})`);
  console.log(`  Stops validated:    ${validation.summary.stopsValidated}`);
  console.log(`  Errors:             ${validation.summary.errorCount}`);
  console.log(`  Warnings:           ${validation.summary.warningCount}`);
  console.log(`  Overall status:     ${validation.valid ? 'VALID' : 'INVALID'}`);

  if (validation.errors.length > 0) {
    console.log('\nValidation Errors:');
    for (const err of validation.errors) {
      const rowPart = err.row !== null ? ` row ${err.row}` : '';
      console.log(`  [ERROR] [${err.sheet}${rowPart}] (${err.field}): ${err.message}`);
    }
  }

  if (validation.warnings.length > 0) {
    console.log('\nValidation Warnings:');
    for (const warn of validation.warnings) {
      const rowPart = warn.row !== null ? ` row ${warn.row}` : '';
      console.log(`  [WARN]  [${warn.sheet}${rowPart}] (${warn.field}): ${warn.message}`);
    }
  }

  if (showSamples) {
    console.log('\nSample Transformed Stations (first 3):');
    console.log(JSON.stringify(transformed.stations.slice(0, 3), null, 2));

    console.log('\nSample Transformed Train (first train, first 2 & last stop):');
    const firstTrain = transformed.trains[0];
    if (firstTrain) {
      const previewStops = firstTrain.stops.length > 3
        ? [firstTrain.stops[0], firstTrain.stops[1], firstTrain.stops[firstTrain.stops.length - 1]]
        : firstTrain.stops;
      console.log(JSON.stringify({
        ...firstTrain,
        stops: previewStops
      }, null, 2));
    }
  }
}

async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const workbook = readWorkbook(args.filePath);
  const transformed = transformWorkbook(workbook);
  const validation = await validateDataset(transformed);

  printReport({
    filePath: args.filePath,
    transformed,
    validation,
    mode: args.apply ? 'APPLY (MongoDB write)' : 'DRY-RUN (no database connection)',
    showSamples: args.showSamples
  });

  if (!validation.valid) {
    console.error('\nAborting: validation failed. Zero database writes performed.');
    process.exitCode = 1;
    return;
  }

  if (args.dryRun) {
    console.log('\nDry-run complete. No database connection opened and no writes performed.');
    return;
  }

  // --apply path: connect to MongoDB Atlas via existing env/db config without requiring JWT_SECRET
  loadEnv();
  const mongodbUri = process.env.MONGODB_URI;
  if (typeof mongodbUri !== 'string' || mongodbUri.trim().length === 0) {
    throw new Error('MONGODB_URI is required for --apply mode');
  }

  try {
    await connectDB(mongodbUri);
    const seedReport = await runIdempotentSeed(transformed);
    console.log('\nDatabase Seed Summary:');
    console.log(
      `  Stations -> inserted: ${seedReport.stations.inserted}, updated: ${seedReport.stations.updated}, unchanged: ${seedReport.stations.unchanged}, failed: ${seedReport.stations.failed}`
    );
    console.log(
      `  Trains   -> inserted: ${seedReport.trains.inserted}, updated: ${seedReport.trains.updated}, unchanged: ${seedReport.trains.unchanged}, failed: ${seedReport.trains.failed}`
    );
    if (seedReport.errors.length > 0) {
      console.log('\nSeed Write Errors:');
      for (const e of seedReport.errors) {
        console.log(`  [ERROR] [${e.collection}] (${e.key}): ${e.message}`);
      }
      process.exitCode = 1;
    }
  } finally {
    if (mongoose.connection && mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(`Seed failed: ${err.message}`);
    process.exitCode = 1;
  });
}

module.exports = {
  DEFAULT_WORKBOOK_PATH,
  parseArgs,
  printReport,
  main
};
