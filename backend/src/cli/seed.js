require('../config/env');
const { connectDB } = require('../config/db');
const { seedDatabase } = require('../services/seedService');

(async () => {
  try {
    await connectDB();
    await seedDatabase();
    console.log('ESCAPE demo data is ready.');
    process.exit(0);
  } catch (error) {
    console.error('Could not seed the database:', error.message);
    process.exit(1);
  }
})();
