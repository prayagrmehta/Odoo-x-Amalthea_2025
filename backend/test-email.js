require("dotenv").config();
const nodemailer = require("nodemailer");

// Test email configuration
const testEmailConfig = async () => {
  console.log("🔍 Testing Email Configuration...\n");

  console.log("Environment Variables:");
  console.log("EMAIL_USER:", process.env.EMAIL_USER);
  console.log(
    "EMAIL_PASS:",
    process.env.EMAIL_PASS
      ? "✅ Set (length: " + process.env.EMAIL_PASS.length + ")"
      : "❌ Not set"
  );
  console.log("SMTP_HOST:", process.env.SMTP_HOST);
  console.log("SMTP_PORT:", process.env.SMTP_PORT);
  console.log("");

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  try {
    console.log("🔌 Testing connection to Gmail...");
    await transporter.verify();
    console.log("✅ Email connection successful! Emails will be sent.");

    // Test sending an email
    console.log("📧 Sending test email...");
    const info = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: process.env.EMAIL_USER, // Send to yourself for testing
      subject: "✅ Expense Manager - Email Test Successful",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; max-width: 600px;">
            <h2 style="color: #017e84;">🎉 Email Service Working!</h2>
            <p>Your Expense Manager email service is now configured correctly.</p>
            <p><strong>Test completed at:</strong> ${new Date().toLocaleString()}</p>
            <p style="color: #666; font-size: 14px; margin-top: 20px;">
              This is a test email from your Expense Manager application.
            </p>
          </div>
        </div>
      `,
    });

    console.log("✅ Test email sent successfully!");
    console.log("Message ID:", info.messageId);
    console.log("\n🎉 Email service is fully functional!");
  } catch (error) {
    console.log("❌ Email connection failed:", error.message);
    console.log("\n🔧 Solutions:");

    if (error.message.includes("Application-specific password required")) {
      console.log(
        "1. ⚠️  Gmail requires an App Password, not your regular password"
      );
      console.log("2. 📖 Follow the setup guide in GMAIL_SETUP.md");
      console.log(
        "3. 🔑 Generate App Password: https://myaccount.google.com/apppasswords"
      );
      console.log("4. 🔄 Update EMAIL_PASS in .env file");
    } else if (error.message.includes("Invalid login")) {
      console.log("1. ❓ Check if EMAIL_USER is correct");
      console.log("2. 🔑 Make sure you're using Gmail App Password");
      console.log("3. 🔐 Enable 2-Factor Authentication on Gmail");
    } else {
      console.log("1. 🌐 Check internet connection");
      console.log("2. 🔄 Restart the server");
      console.log("3. 📖 Check GMAIL_SETUP.md for troubleshooting");
    }

    console.log(
      "\n💡 Current fallback: The system will show temporary passwords instead of sending emails."
    );
  }
};

testEmailConfig();
