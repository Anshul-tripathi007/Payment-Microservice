const express=require('express')
const authController=require('../controller/authController')

const router=express.Router()

router.post('/register',authController.RegisterUser)
router.post('/login',authController.loginUser)

module.exports=router