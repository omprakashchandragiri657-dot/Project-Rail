const path = require('path');
const dotenv = require('dotenv');

let loaded = false;

const loadEnv = (envPath = path.resolve(__dirname, '../.env')) => {
  if (loaded) {
    return process.env;
  }

  dotenv.config({ path: envPath });
  loaded = true;
  return process.env;
};

module.exports = { loadEnv };
