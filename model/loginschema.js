const loginSchema = new mongoose.Schema({
  username: String,
  location: {
    latitude: Number,
    longitude: Number,
    accuracy: Number,
    timestamp: Number,
  },
 
  typingSpeed: String,
  timestamp: String,
});

export const LoginAttempt = mongoose.model('LoginAttempt', loginSchema);