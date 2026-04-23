import mongoose from "mongoose";

const connectDB = async () => {
  const defaultLocal = 'mongodb://127.0.0.1:27017/vims';
  const mongoURI = process.env.MONGO_URI || defaultLocal;

  try {
    console.log('Attempting MongoDB connection to:', mongoURI);
    const conn = await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {

    console.error(`MongoDB connection error: ${error.message}`);
    console.error('If you expect MongoDB to run locally, start it (or set MONGO_URI in your .env).');

    if (process.env.NODE_ENV === 'production') {
      console.error('Production environment detected: exiting due to DB connection failure.');
      process.exit(1);
    }
  }
};

export default connectDB;
