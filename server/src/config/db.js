import mongoose from 'mongoose';

mongoose.set('strictPopulate', false);

let lastDbError = null;
let retryTimer = null;

function sanitizeErrorMessage(message) {
  return String(message || 'Unknown database error').replace(/\/\/[^@]+@/g, '//***:***@');
}

export function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const readyState = mongoose.connection.readyState;
  return {
    state: states[readyState] || 'unknown',
    connected: readyState === 1,
    host: mongoose.connection.host || null,
    error: readyState === 1 ? null : lastDbError,
  };
}

const connectDB = async () => {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    lastDbError = 'MONGODB_URI environment variable is not set';
    console.error(`[DB] Error: ${lastDbError}`);
    return false;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    lastDbError = null;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    lastDbError = sanitizeErrorMessage(error?.message);
    console.error(`[DB] Connection error: ${lastDbError}`);
    if (!retryTimer) {
      retryTimer = setTimeout(() => {
        retryTimer = null;
        connectDB();
      }, 15000);
      retryTimer.unref?.();
    }
    return false;
  }
};

mongoose.connection.on('connected', () => {
  lastDbError = null;
});

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
  lastDbError = sanitizeErrorMessage(err?.message);
  console.error(`MongoDB connection error: ${lastDbError}`);
});

export default connectDB;
