const mongoose = require('mongoose');
const config = require('./env');

async function connectDB(uriOverride) {
  const uri = uriOverride || config.mongodbUri;
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
