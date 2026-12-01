const express = require('express');
const cookieParser=require('cookie-parser')

const authRouter =require('./routes/auth.routes')
const accountRouter=require('./routes/account.routes')
const transactionRouter=require('../src/routes/transaction.routes')
const {authMiddleware}=require('./middleware/authMiddleware')

const app = express()

app.use(express.json())
app.use(cookieParser())

app.use('/auth/',authRouter)
app.use('/account/',authMiddleware,accountRouter)
app.use('/transaction',transactionRouter)

module.exports=app