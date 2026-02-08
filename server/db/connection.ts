import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cortexa';

/**
 * Professional MongoDB Connection Handler
 * Includes retry logic, standard mongoose options, and event monitoring
 */
export const connectDB = async (retryCount = 4) => {
  const options = {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    family: 4 // Force IPv4 to avoid localhost resolution issues
  };

  try {
    console.log(`📡 Connecting to Neural Database at: ${MONGODB_URI}`);
    await mongoose.connect(MONGODB_URI, options);

    // Setup connection event listeners
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB runtime error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB disconnected. Attempting to re-establish uplink...');
    });

    console.log('✅ Neural Database Uplink: ONLINE');
  } catch (error: any) {
    if (retryCount > 0) {
      console.warn(`⚠️ Uplink failure. Retrying node synchronization... (${retryCount} attempts remaining)`);
      await new Promise(resolve => setTimeout(resolve, 3000));
      return connectDB(retryCount - 1);
    }

    console.error('📋 DATABASE_CRITICAL_ERROR:');
    console.error(`- Error: ${error.message}`);
    console.error('- Resolution: Run "npm run db:fix" to auto-configure the Database Service.');
    console.error('  (This will set MongoDB to start automatically and fix permission issues).');

    // Throw error instead of process.exit to allow caller (server index) to handle it
    throw error;
  }
};

export const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    console.log('🔌 Neural Database Uplink: OFFLINE');
  } catch (error) {
    console.error('❌ Error during database disconnect:', error);
  }
};

