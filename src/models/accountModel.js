const mongoose= require('mongoose')
const Ledger=require('./ledgerModel')

const accountSchema=new mongoose.Schema({
    user : {
        type: mongoose.Schema.Types.ObjectId,
        ref : "User",
        required : [true, "Account should be associated with an user"],
        index :true
    },  

    status : {
        type: String,
        enum : {
            values : ['ACTIVE','FROZEN','CLOSED']
        },
        default : 'ACTIVE'
    },

    currency:{
        type:String,
        required:[true,'Currency is required for creating an account'],
        default : 'INR'
    },

    // bumped inside every outgoing transfer so concurrent transfers from the same account conflict
    lockVersion : {
        type : Number,
        default : 0
    }
},{
    timestamps:true
})

accountSchema.index({user:1,status : 1})

accountSchema.methods.getBalance= async function (session=null){
    const balanceData= await Ledger.aggregate([
        {$match : {account : this._id}},

        {
      $group: {
        _id: null,
        totalCredit: { $sum: { $cond: [{ $eq: ['$type', 'CREDIT'] }, '$amount', 0] } },
        totalDebit:  { $sum: { $cond: [{ $eq: ['$type', 'DEBIT']  }, '$amount', 0] } }
      }
    }
  ]).session(session)

  if(balanceData.length==0) return 0;

  return balanceData[0].totalCredit - balanceData[0].totalDebit

}

const Account=mongoose.model("account",accountSchema)

module.exports=Account