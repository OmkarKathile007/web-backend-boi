import mongoose from "mongoose";

const keystrokeSchema = new mongoose.Schema(
  {
    id: Number,
    key: String,
    type: { type: String, enum: ["hold", "flight"] },
    time: Number,
    timestamp: Number,
  },
  { _id: false }
);

const loginSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true },
    useremail: { type: String, required: true, trim: true },
    ip:{ type: String },
    city:{ type: String },
    location: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      timestamp: Number,
    },
    keystrokeData: { type: [keystrokeSchema], default: [] },
    typingSpeed: String,
    sessionId: { type: String, required: true },
    timestamp: { type: String, default: () => new Date().toISOString() },
    
  },
  { timestamps: true }
);

const LoginAttempt = mongoose.model("LoginAttempt", loginSchema);
export default LoginAttempt;
