const readline = require('readline');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { loadEnv } = require('./config/env');
const User = require('./models/User');

const ask = (question) =>
  new Promise((resolve) => {
    const terminal = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    terminal.question(question, (answer) => {
      terminal.close();
      resolve(answer.trim());
    });
  });

const askHidden = (question) =>
  new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== 'function') {
      reject(new Error('Run this command in an interactive terminal to enter the password securely.'));
      return;
    }

    let value = '';
    const finish = (error) => {
      input.off('data', onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') {
          finish(new Error('Admin creation cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          finish();
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
        } else {
          value += character;
        }
      }
    };

    process.stdout.write(question);
    input.setRawMode(true);
    input.resume();
    input.on('data', onData);
  });

const run = async () => {
  if (process.env.RAILRESERVE_ADMIN_BOOTSTRAP !== 'ON') {
    throw new Error('Set RAILRESERVE_ADMIN_BOOTSTRAP=ON for this one-time local operation.');
  }

  loadEnv();
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required in backend/.env.');
  }

  const name = await ask('Admin full name: ');
  const email = (await ask('Admin email: ')).toLowerCase();
  if (!name) throw new Error('Name is required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.');
  }

  const password = await askHidden('Password (input hidden): ');
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }
  const confirmation = await askHidden('Confirm password (input hidden): ');
  if (password !== confirmation) {
    throw new Error('Passwords do not match.');
  }
  if ((await ask('Type CREATE ADMIN to confirm: ')) !== 'CREATE ADMIN') {
    throw new Error('Admin creation cancelled.');
  }

  try {
    await connectDB(process.env.MONGODB_URI);
    if (await User.exists({ role: 'admin' })) {
      throw new Error('An admin account already exists; bootstrap is limited to initial setup.');
    }
    if (await User.exists({ email })) {
      throw new Error('That email is already registered.');
    }

    await User.create({ name, email, password, role: 'admin' });
    console.log(`Admin account created for ${email}.`);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

run().catch((error) => {
  const message = error.message.replace(
    /mongodb(?:\+srv)?:\/\/[^@\s]+@/gi,
    'mongodb[REDACTED]@'
  );
  console.error(`Admin bootstrap failed: ${message}`);
  process.exitCode = 1;
});
