const mongoose= require('mongoose')

const transactionSchema= new mongoose.Schema({
    fromAccount : {
        type:mongoose.Schema.Types.ObjectId,
        ref : 'account',
        index : true,
        required : [true,"Transaction must be associated with a from account"]
    },

    toAccount : {
        type:mongoose.Schema.Types.ObjectId,
        ref : 'account',
        index : true,
        required : [true,"Transaction must be associated with a from account"]
    },

    status : {
        type : String,
        enum : {
            values : ["PENDING","COMPLETED","FAILED","REVERSED"],
            message : "Status can either be pending, completed, reversed or failed"
        }
    },

    amount : {
        type : Number,
        required : [true, "Transaction amount is required"],
        min : [0, "Transaction amount can not be negative"]
    },

    idempotencyKey : {
        type : String,
        required : [true, "Idempotency Key is required for a transaction"],
        index : true,
        unique : true
    }
},{
    timestamps:true
})

const Transaction = mongoose.model("transaction",transactionSchema)

module.exports=Transaction