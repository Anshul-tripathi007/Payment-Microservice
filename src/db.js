const mongoose= require('mongoose')


const connectToDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.DB_connection);
    console.log(`Database connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (err) {
    console.error(`DB connection failed: ${err.message}`);
    process.exit(1);
  }

  mongoose.connection.on("error", (err) => {
    console.error(`DB connection error: ${err.message}`);
  });
}

module.exports=connectToDB
