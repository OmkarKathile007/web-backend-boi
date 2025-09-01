import mongoose from "mongoose";
// const { Schema } = mongoose.Schema;
const { Schema } = mongoose;

const userSchema = new Schema({
  username: { type: String, required: true, unique: true },
 
  email: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now }
});



const User = mongoose.model("User", userSchema);
export default User;
