# 📧 Gmail App Password Setup Guide

## Quick Fix for Email Issues

Your email service is showing a fallback message because Gmail requires an **App Password** instead of your regular account password.

## Step-by-Step Setup

### 1. Enable 2-Factor Authentication

1. Go to [Google Account Settings](https://myaccount.google.com/)
2. Click on **Security** in the left menu
3. Under "Signing in to Google", click **2-Step Verification**
4. Follow the setup process if not already enabled

### 2. Generate App Password

1. Still in **Security** settings
2. Under "Signing in to Google", click **App passwords**
3. You might need to verify your password again
4. In the dropdown:
   - Select app: **Mail**
   - Select device: **Other (Custom name)**
   - Type: **Expense Manager**
5. Click **Generate**
6. **Copy the 16-character password** (it looks like: `abcd efgh ijkl mnop`)

### 3. Update Your .env File

Replace the current password in your `.env` file:

```env
# Email Configuration (Gmail)
EMAIL_USER=sonisahil099@gmail.com
EMAIL_PASS=abcd efgh ijkl mnop  # Replace with your App Password
FRONTEND_URL=http://localhost:5175
```

### 4. Restart Your Server

```bash
cd backend
node server.js
```

## Test Email Functionality

After setting up the App Password:

1. Go to your frontend login page
2. Click "Forgot Password?"
3. Enter your email: `sonisahil099@gmail.com`
4. Check your Gmail inbox for the password reset email

## Troubleshooting

### Still getting fallback messages?

- Double-check the App Password is correct (no spaces)
- Make sure 2FA is enabled on your Google account
- Restart your backend server after changing .env

### Alternative: Use Another Email Service

If Gmail is problematic, you can use other services:

**Outlook/Hotmail:**

```env
EMAIL_USER=your-email@outlook.com
EMAIL_PASS=your-password
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
```

**Yahoo:**

```env
EMAIL_USER=your-email@yahoo.com
EMAIL_PASS=your-password
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=587
```

## Security Notes

⚠️ **Important:**

- Never share your App Password
- The App Password is different from your Gmail password
- You can revoke App Passwords anytime from Google Account settings
- Use environment variables (never hardcode passwords)

## Current Status

✅ Nodemailer is installed  
✅ Email service is configured  
❌ Gmail App Password needed  
⚡ Fallback system works for testing

Once you complete the Gmail setup, emails will be sent automatically instead of showing the fallback message.
