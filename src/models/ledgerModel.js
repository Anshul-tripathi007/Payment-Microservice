const mongoose= require('mongoose')

const ledgerSchema= new mongoose.Schema({
    account : {
        type:mongoose.Schema.Types.ObjectId,
        ref : 'account',
        index : true,
        required : [true,"Ledger must be associated with an account"],
        immutable : true
    },

    transaction : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'transaction',
        required : [true,"Ledger must be associated with a transaction"],
        immutable : true
    },

    type : {
        type : String,
        enum : {
            values : ["CREDIT","DEBIT"],
            message : "Type can either be CREDIT or DEBIT"
        },
        required : [true,"Ledger type is required"],
        immutable : true
    },

    amount : {
        type : Number,
        required : [true, "Amount is required for Ledger"],
        min : [0, "Transaction amount can not be negative"],
        immutable : true
    }

},{
    timestamps:true
})

const preventLedgerModification=()=>{
    throw new Error("Ledger entry can not be modified")
}

ledgerSchema.pre('findOneAndUpdate',preventLedgerModification);
ledgerSchema.pre('updateOne',preventLedgerModification);
ledgerSchema.pre('deleteOne',preventLedgerModification);
ledgerSchema.pre('deleteMany',preventLedgerModification);
ledgerSchema.pre('replaceOne',preventLedgerModification);

const Ledger = mongoose.model("ledger",ledgerSchema)

module.exports= Ledger