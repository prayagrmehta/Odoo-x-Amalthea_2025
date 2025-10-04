const nodemailer = require("nodemailer");

// Create transporter with Gmail (you can change this to any email provider)
const createTransporter = () => {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER || "your-email@gmail.com", // Your Gmail
      pass: process.env.EMAIL_PASS || "your-app-password", // Your Gmail App Password
    },
  });
};

// Alternative configuration for other email providers
const createCustomTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: process.env.SMTP_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

// Send password reset email
const sendPasswordResetEmail = async (userEmail, newPassword, userName) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: process.env.EMAIL_USER || "noreply@expensemanager.com",
      to: userEmail,
      subject: "🔐 Password Reset Request - Expense Manager",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <div style="text-align: center; margin-bottom: 30px;">
              <div style="width: 60px; height: 60px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); margin: 0 auto; border-radius: 10px; display: flex; align-items: center; justify-content: center;">
                <span style="color: white; font-size: 24px; font-weight: bold;">E</span>
              </div>
              <h1 style="color: #333; margin-top: 20px; margin-bottom: 10px;">Password Reset Request</h1>
            </div>
            
            <p style="color: #555; line-height: 1.6; font-size: 16px;">
              Hello <strong>${userName || "User"}</strong>,
            </p>
            
            <p style="color: #555; line-height: 1.6; font-size: 16px;">
              We received a request to reset your password for your Expense Manager account. Your new temporary password is:
            </p>
            
            <div style="background-color: #f8f9fa; border: 2px dashed #e9ecef; padding: 20px; margin: 20px 0; text-align: center; border-radius: 8px;">
              <h2 style="color: #495057; font-family: 'Courier New', monospace; letter-spacing: 2px; margin: 0;">
                ${newPassword}
              </h2>
            </div>
            
            <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px;">
              <p style="margin: 0; color: #856404; font-weight: 500;">
                ⚠️ <strong>Important Security Notice:</strong>
              </p>
              <ul style="color: #856404; margin: 10px 0 0 20px; padding: 0;">
                <li>This is a temporary password that expires in 24 hours</li>
                <li>Please log in and change it immediately</li>
                <li>Never share this password with anyone</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || "http://localhost:5175"}" 
                 style="background-color: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 500;">
                Login to Your Account
              </a>
            </div>
            
            <p style="color: #6c757d; font-size: 14px; line-height: 1.5; margin-top: 30px;">
              If you didn't request this password reset, please ignore this email or contact our support team immediately.
            </p>
            
            <div style="border-top: 1px solid #e9ecef; margin-top: 30px; padding-top: 20px; text-align: center;">
              <p style="color: #6c757d; font-size: 12px; margin: 0;">
                This is an automated message from Expense Manager. Please do not reply to this email.
              </p>
            </div>
          </div>
        </div>
      `,
    };

    const result = await transporter.sendMail(mailOptions);
    console.log("Password reset email sent successfully:", result.messageId);
    return true;
  } catch (error) {
    console.error("Failed to send password reset email:", error);
    throw error;
  }
};

// Send welcome email for new users
const sendWelcomeEmail = async (userEmail, userName, tempPassword) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: process.env.EMAIL_USER || "noreply@expensemanager.com",
      to: userEmail,
      subject: "🎉 Welcome to Expense Manager!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #333;">Welcome to Expense Manager!</h1>
          <p>Hello ${userName},</p>
          <p>Your account has been created successfully. You can now start managing your expenses.</p>
          ${
            tempPassword
              ? `<p><strong>Your temporary password:</strong> <code>${tempPassword}</code></p>`
              : ""
          }
          <p>Please log in and update your password for security.</p>
          <a href="${
            process.env.FRONTEND_URL || "http://localhost:5175"
          }" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
            Get Started
          </a>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log("Welcome email sent successfully");
    return true;
  } catch (error) {
    console.error("Failed to send welcome email:", error);
    return false;
  }
};

module.exports = {
  sendPasswordResetEmail,
  sendWelcomeEmail,
};
