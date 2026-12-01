const User=require('../models/userModel')
const jwt=require('jsonwebtoken')

const authMiddleware=async(req,res,next)=>{

    const token= req.cookies.token || req.headers.authorization?.split(' ')[1]

    if(!token) return res.status(401).json({
        message : "Unauthorized access"
    })

    let decoded
    try {
        decoded=jwt.verify(token, process.env.JWT_Secret)
    } catch (err) {
        return res.status(401).json({
            message : "Unauthorized access"
        })
    }

    const user= await User.findById(decoded.userId)

    if(!user) return res.status(401).json({
        message : "Unauthorized access"
    })

    req.user=user

    return next()
}

// like authMiddleware, but only lets system users through
const authSystemUserMiddleware=async(req,res,next)=>{

    const token= req.cookies.token || req.headers.authorization?.split(' ')[1]

    if(!token) return res.status(401).json({
        message : "Unauthorized access"
    })

    let decoded
    try {
        decoded=jwt.verify(token, process.env.JWT_Secret)
    } catch (err) {
        return res.status(401).json({
            message : "Unauthorized access"
        })
    }

    const user= await User.findById(decoded.userId).select('+systemUser')

    if(!user) return res.status(401).json({
        message : "Unauthorized access"
    })

    if(!user.systemUser) return res.status(403).json({
        message : "Forbidden: system user access only"
    })

    req.user=user

    return next()
}

module.exports={
    authMiddleware,
    authSystemUserMiddleware
}