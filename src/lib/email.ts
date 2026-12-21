import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS,
  },
});

export const sendEmail = async ({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) => {
  try {
    const info = await transporter.sendMail({
      from: `"KarigorHaat" <${process.env.GMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log("Message sent: %s", info.messageId);
    return info;
  } catch (error) {
    console.error("Error sending email:", error);
    throw error;
  }
};

export const sendVerificationEmail = async (email: string, otp: string) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Verify your email address</h2>
      <p>Your verification code is:</p>
      <h1 style="font-size: 32px; letter-spacing: 5px; color: #4F46E5;">${otp}</h1>
      <p>This code will expire in 10 minutes.</p>
      <p>If you didn't request this, please ignore this email.</p>
    </div>
  `;
  return sendEmail({ to: email, subject: "Verify your email - KarigorHaat", html });
};

export const sendPasswordResetEmail = async (email: string, otp: string) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Reset your password</h2>
      <p>Your password reset code is:</p>
      <h1 style="font-size: 32px; letter-spacing: 5px; color: #4F46E5;">${otp}</h1>
      <p>This code will expire in 10 minutes.</p>
      <p>If you didn't request this, please ignore this email.</p>
    </div>
  `;
  return sendEmail({
    to: email,
    subject: "Reset your password - KarigorHaat",
    html,
  });
};

export const sendReviewReportEmail = async ({
  artisanName,
}: {
  artisanName: string;
}) => {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.GMAIL_USER || "admin@karigorhaat.com";

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Review Reported</h2>
      <p>A review for artisan <strong>\${artisanName}</strong> has been reported.</p>
      <p>Please check the admin dashboard for details.</p>
    </div>
  `;

  return sendEmail({
    to: adminEmail,
    subject: `[Report] Review for \${artisanName}`,
    html,
  });
};
