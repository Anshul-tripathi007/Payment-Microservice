const Account=require('../models/accountModel')

const registerAccount=async (req,res)=>{
    const user=req.user;

    const account= await Account.create({
        user : user._id
    })

    res.status(201).json({
        account
    })


}

const getBalance=async(req,res)=>{
    const account=await Account.findOne({user : req.user._id, status : 'ACTIVE'})

    if(!account) return res.status(404).json({
        message : "No active account found for this user"
    })

    const balance=await account.getBalance()

    return res.status(200).json({
        accountId : account._id,
        currency : account.currency,
        balance
    })
}

module.exports={
    registerAccount,
    getBalance
}