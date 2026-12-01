const {Router} =require('express')
const transactionController=require('../controller/transactionController')
const {authMiddleware,authSystemUserMiddleware}=require('../middleware/authMiddleware')

const transactionRouter= Router()

transactionRouter.post('/new',authMiddleware,transactionController.createTransaction)
transactionRouter.post('/system/initial-funds',authSystemUserMiddleware,transactionController.createInitialFundsTransaction)
module.exports=transactionRouter