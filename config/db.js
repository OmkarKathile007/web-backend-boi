import mongoose from "mongoose";
import logger from "../utils/logger.js";

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    logger.error("MONGO_URI not set in environment");
    throw new Error("MONGO_URI not set");
  }

  try {
    await mongoose.connect(uri, {
      // mongoose v7 no longer needs useNewUrlParser/useUnifiedTopology but harmless
    });
    logger.info(" MongoDB Atlas Connected");
  } catch (err) {
    logger.error(" MongoDB Atlas Connection Error", err);
    process.exit(1);
  }
};

export default connectDB;
