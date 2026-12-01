const express=require('express')

const accountRouter=express.Router()
const accountController=require('../controller/accountController')

accountRouter.post('/register',accountController.registerAccount)
accountRouter.get('/balance',accountController.getBalance)

module.exports=accountRouter