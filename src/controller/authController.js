const User=require('../models/userModel')
const jwt=require('jsonwebtoken')
const { sendRegistrationEmail }=require('../service/emailService')

const RegisterUser=async (req,res)=>{
    const {email,password,name} =req.body

    if(typeof name!=="string" || !name.trim() || typeof email!=="string" || typeof password!=="string"){
        return res.status(400).json({
            message : "name, email and password are required"
        })
    }

    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){
        return res.status(400).json({
            message : "Please provide a valid email"
        })
    }

    if(password.length<6){
        return res.status(400).json({
            message : "Password should contain at least 6 characters"
        })
    }

    const userExists=await User.findOne({
        email:email
    })

    if(userExists) return res.status(422).json({
        message : "User already exists",
        status : "failed"
    })

    const user= await User.create({
        name: name,
        email : email,
        password : password
    })

    const token=jwt.sign({userId : user._id},process.env.JWT_Secret,{expiresIn:"1d"});

    res.cookie("token",token,{ httpOnly: true });

    res.status(201).json({
        user : {
            _id:user._id,
            email : user.email,
            name : user.name
        },
        token
    })

    sendRegistrationEmail(user).catch((err)=>{
        console.error(`Registration email failed: ${err.message}`)
    })
}

const loginUser=async (req,res)=>{
    const {email,password}=req.body;

    if(typeof email!=="string" || typeof password!=="string" || !email || !password){
        return res.status(400).json({
            message : "Email and password are required"
        })
    }

    const user= await User.findOne({email}).select('+password')
    if(!user) return res.status(401).json({
        message : "Invalid email or password"
    })

    const pwdMatch=await user.comparePassword(password)
    if(!pwdMatch) return res.status(401).json({
        message : "Invalid email or password"
    })

    const token=jwt.sign({userId : user._id},process.env.JWT_Secret,{expiresIn:"1d"});

    res.cookie("token",token,{ httpOnly: true });

    res.status(200).json({
        user : {
            _id:user._id,
            email : user.email,
            name : user.name
        },
        token
    })

}

module.exports={
    RegisterUser,loginUser
}