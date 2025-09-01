// import mongoose from 'mongoose';

// const PointSchema = new mongoose.Schema({
//   x: Number,
//   y: Number,
//   pressure: Number,
//   timestamp: Number,
// }, { _id: false });

// const MetricsSchema = new mongoose.Schema({
//   speed: Number,
//   pressure: Number,
//   complexity: Number
// }, { _id: false });

// const PatternSchema = new mongoose.Schema({
//   user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
//   points: [PointSchema],
//   metrics: MetricsSchema,
//   timestamp: { type: Date, default: Date.now },
//   ip: String,
//   sessionId: String,
//   userAgent: String,
//   createdAt: { type: Date, default: Date.now }
// });

// export default mongoose.model('Pattern', PatternSchema);



// ./model/Pattern.js
import mongoose from 'mongoose';

const PointSchema = new mongoose.Schema({
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  pressure: { type: Number, required: false, default: 0.5 },
  timestamp: { type: Number, required: false }, // client epoch ms
}, { _id: false });

const MetricsSchema = new mongoose.Schema({
  speed: { type: Number, default: 0 },
  pressure: { type: Number, default: 0 },
  complexity: { type: Number, default: 0 },
}, { _id: false });

const PatternSchema = new mongoose.Schema({
  username: { type: String, index: true },
  useremail: { type: String, index: true },
  sessionId: { type: String, index: true },
  points: { type: [PointSchema], required: true },
  metrics: { type: MetricsSchema, required: true },
  attemptIndex: { type: Number, default: 0 },
  clientTimestamp: { type: Date },
  receivedAt: { type: Date, default: Date.now },
}, {
  collection: process.env.PATTERN_COLLECTION || 'patterns',
});

export default mongoose.model('Pattern', PatternSchema);
