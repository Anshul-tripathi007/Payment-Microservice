const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  },
});

const sendEmail = async ({ to, subject, text }) => {
  return await transporter.sendMail({
    from: `"Payment Service" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
  });
};

const sendRegistrationEmail = async (user) => {
  return await sendEmail({
    to: user.email,
    subject: 'Welcome to Payment Service',
    text: `Hi ${user.name},\n\nYour account has been created successfully.\n\nIf this wasn't you, please contact us.`,
  });
};

const formatAmount = (amount, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount);

const sendTransactionSuccessEmail = async (user, transaction) => {
  return await sendEmail({
    to: user.email,
    subject: 'Transaction successful',
    text: `Hi ${user.name},

Your transaction of ${formatAmount(transaction.amount, transaction.currency)} was completed successfully.

Transaction ID: ${transaction._id}
Date: ${new Date(transaction.updatedAt || Date.now()).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}

If you did not make this transaction, please contact us immediately.`,
  });
};

const sendTransactionFailureEmail = async (user, transaction, reason = 'The transaction could not be processed.') => {
  return await sendEmail({
    to: user.email,
    subject: 'Transaction failed',
    text: `Hi ${user.name},

Your transaction of ${formatAmount(transaction.amount, transaction.currency)} could not be completed.

Reason: ${reason}
${transaction._id ? `Transaction ID: ${transaction._id}
` : ''}
No money has been deducted from your account. You can try again.`,
  });
};

const verifyEmailConnection = async () => {
  return await transporter.verify();
};

module.exports = {
  sendEmail,
  sendRegistrationEmail,
  sendTransactionSuccessEmail,
  sendTransactionFailureEmail,
  verifyEmailConnection,
};
