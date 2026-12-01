const mongoose = require('mongoose');
const bcrypt= require('bcryptjs');

// 1. Define Schema
const userSchema = new mongoose.Schema({
  email: { type: String, required: [true,"Email is required"], unique: [true,"Email already exists"], trim:true, lowercase:true },
  name: { type: String, required: [true,"Name is required for creating an account"], lowercase: true },
  password: {type: String, required: [true,"Password is required for creating an account"],
    minlength : [6,"Password should contain at least 6 characters"], select : false
  },
  // set only directly in the database; can't be set through the API
  systemUser: { type: Boolean, default: false, immutable: true, select: false }
}, { timestamps: true });

userSchema.pre("save", async function (){
    if(!this.isModified("password")) return;

    const hash = await bcrypt.hash(this.password,10)
    this.password=hash;
})

userSchema.methods.comparePassword = async function (password){
    return await bcrypt.compare(password,this.password);
}
// 2. Compile to Model
const User = mongoose.model('User', userSchema);

module.exports = User;