const Transaction=require('../models/transactionModel')
const Ledger = require('../models/ledgerModel')
const Account = require('../models/accountModel')
const emailService=require('../service/emailService')
const mongoose=require('mongoose')

// TRANSACTION :
// 1.validate request
// 2.validate idempotencyKey
// 3.check both account status
// 4. check senders balance >0
// 5.create transaction / start a session
// 6.create debit ledger entry
// 7.create credit ledger entry
// 8.mark transaction completed
// 9.commit transaction / session
// 10.send email notification


const createTransaction=async(req,res)=>{

    //1.validate request
    const {fromAccount,toAccount,amount,idempotencyKey} = req.body

    if(!fromAccount || !toAccount || !amount || !idempotencyKey){
        return res.status(400).json({
            message : "fromAccount, toAccount, amount, idempotencyKey are required"
        })
    }

    const isObjectId=(id)=>typeof id==="string" && /^[0-9a-f]{24}$/i.test(id)

    if(!isObjectId(fromAccount) || !isObjectId(toAccount)){
        return res.status(400).json({
            message : "Invalid from or to account"
        })
    }

    if(typeof amount!=="number" || !Number.isFinite(amount) || amount<=0){
        return res.status(400).json({
            message : "Amount must be a positive number"
        })
    }

    const fromAccExists= await Account.findById(fromAccount)
    const toAccExists= await Account.findById(toAccount)

    if(!fromAccExists || !toAccExists){
        return res.status(400).json({
            message : "Invalid from or to account"
        })
    }

    // only the owner of fromAccount may send money from it
    if(!fromAccExists.user.equals(req.user._id)){
        return res.status(403).json({
            message : "You can only send money from your own account"
        })
    }

    //2.validate idempotencyKey
    const sameTrxnExists= await Transaction.findOne({
        idempotencyKey
    })

    if(sameTrxnExists){
        if(sameTrxnExists.status=="COMPLETED") {
            return res.status(200).json({
                message : "Transaction already completed",
                transaction : sameTrxnExists
            })
        }

        else if(sameTrxnExists.status=="PENDING"){
            return res.status(200).json({
                message : "Transaction is still processing"
            })
        }

        else if(sameTrxnExists.status=="FAILED"){
            return res.status(500).json({
                message : "Transaction failed, please retry"
            })
        }

        else{
            return res.status(500).json({
                message : "Transaction was reversed, please retry"
            })
        }
    }

    //3. validate both account status
    if(fromAccExists.status!="ACTIVE" || toAccExists.status!="ACTIVE"){
        return res.status(400).json({
            message : "Both account status must be active for a transation"
        })
    }

    // 4-9. lock sender's account, check balance, write transaction + ledger (atomic)
    // withTransaction retries the whole callback on a write conflict, so a retry re-checks the balance
    const session = await mongoose.startSession()
    let transaction

    try {
        await session.withTransaction(async ()=>{
            // LOCK: write to the sender's account first; a concurrent transfer from the same
            // account hits a write conflict and is retried after this one commits
            await Account.updateOne(
                { _id : fromAccExists._id },
                { $inc : { lockVersion : 1 } },
                { session }
            )

            // 4. check senders balance inside the lock (skipped only for the system account on the initial-funds route)
            if(!req.user.systemUser){
                const balance= await fromAccExists.getBalance(session)

                if(balance < amount){
                    const err=new Error("Insufficient balnce in the account")
                    err.status=400
                    throw err // not a transient error, so withTransaction aborts without retrying
                }
            }

            // 5.create transaction
            ;[transaction] = await Transaction.create([{
                fromAccount : fromAccExists._id,
                toAccount : toAccExists._id,
                amount,
                idempotencyKey,
                status : "PENDING"
            }],{session})

            // 6-7.create debit and credit ledger entries
            await Ledger.create([
                { account : fromAccExists._id, amount, transaction : transaction._id, type : "DEBIT" },
                { account : toAccExists._id, amount, transaction : transaction._id, type : "CREDIT" }
            ],{session, ordered : true})

            // 8.mark transaction completed
            transaction.status="COMPLETED";
            await transaction.save({session});
        }) // 9. withTransaction commits here
    } catch (err) {
        if(err.status===400) return res.status(400).json({ message : err.message })
        throw err
    } finally {
        await session.endSession()
    }

    // 10.send email notification to the sender (doesn't delay or fail the response)
    emailService.sendTransactionSuccessEmail(req.user,transaction).catch((err)=>{
        console.error(`Transaction email failed: ${err.message}`)
    })

    return res.status(201).json({
        message : "Transaction completed successfully",
        transaction : transaction
    })

}


// system user only: moves money from the system account into a user's account
// by running the normal createTransaction with the system account as the sender
const createInitialFundsTransaction=async(req,res)=>{
    const {toAccount,amount,idempotencyKey}=req.body

    if(!toAccount || !amount || !idempotencyKey){
        return res.status(400).json({
            message : "toAccount, amount, idempotencyKey are required"
        })
    }

    if(typeof toAccount!=="string" || !/^[a-f\d]{24}$/i.test(toAccount)){
        return res.status(400).json({
            message : "Invalid toAccount"
        })
    }

    if(typeof amount!=="number" || !Number.isFinite(amount) || amount<=0){
        return res.status(400).json({
            message : "Amount must be a positive number"
        })
    }

    const systemAccount= await Account.findOne({ user : req.user._id })

    if(!systemAccount){
        return res.status(400).json({
            message : "System user has no account"
        })
    }

    if(systemAccount._id.equals(toAccount)){
        return res.status(400).json({
            message : "Can not fund the system account itself"
        })
    }

    req.body={
        fromAccount : systemAccount._id.toString(),
        toAccount,
        amount,
        idempotencyKey
    }

    return createTransaction(req,res)
}

module.exports={
    createTransaction,
    createInitialFundsTransaction
}