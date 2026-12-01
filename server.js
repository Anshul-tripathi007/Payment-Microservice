process.loadEnvFile(); // loads .env into process.env
const emailService=require('./src/service/emailService')

const app = require('./src/app');
const connectToDB = require('./src/db')
const PORT = Number(process.env.SERVER_PORT);

app.listen(PORT, () => {
  console.log(`Payment service running on port ${PORT}`);
});

connectToDB();
emailService.verifyEmailConnection()
  .then(() => console.log('Email service ready'))
  .catch((err) => console.error(`Email service unavailable: ${err.message || err.code}`));