// load .env when it exists (local dev); on Render the variables come from the dashboard
try {
  process.loadEnvFile();
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}
const emailService=require('./src/service/emailService')

const app = require('./src/app');
const connectToDB = require('./src/db')
const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 3000);

app.listen(PORT, () => {
  console.log(`Payment service running on port ${PORT}`);
});

connectToDB();
emailService.verifyEmailConnection()
  .then(() => console.log('Email service ready'))
  .catch((err) => console.error(`Email service unavailable: ${err.message || err.code}`));