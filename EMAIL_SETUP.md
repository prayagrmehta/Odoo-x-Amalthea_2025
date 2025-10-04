# Email Configuration Setup

## Gmail Setup (Recommended for Development)

### Step 1: Enable 2-Factor Authentication

1. Go to your Google Account settings
2. Navigate to "Security"
3. Enable 2-Factor Authentication if not already enabled

### Step 2: Generate App Password

1. In Google Account settings, go to "Security"
2. Under "2-Step Verification", click on "App passwords"
3. Select "Mail" as the app and "Other" as the device
4. Enter "Expense Manager" as the device name
5. Copy the generated 16-character password

### Step 3: Update .env File

```env
# Email Configuration
EMAIL_USER=your-actual-email@gmail.com
EMAIL_PASS=your-16-character-app-password
FRONTEND_URL=http://localhost:5175
```

## Alternative Email Providers

### SendGrid

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
EMAIL_USER=apikey
EMAIL_PASS=your-sendgrid-api-key
```

### Outlook/Hotmail

```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
EMAIL_USER=your-email@outlook.com
EMAIL_PASS=your-password
```

### Custom SMTP

```env
SMTP_HOST=your-smtp-server.com
SMTP_PORT=587
EMAIL_USER=your-smtp-username
EMAIL_PASS=your-smtp-password
```

## Testing the Email Functionality

1. **Forgot Password Flow:**

   - Go to login page: http://localhost:5175
   - Click "Forgot your password?"
   - Enter a test email: admin@example.com
   - Check the email inbox for the reset password email

2. **Change Password Flow:**
   - Login to the application
   - Go to Settings page
   - Use the "Change Password" section
   - Verify the password is updated in the database

## Troubleshooting

### Common Issues:

1. **"Authentication failed" error:**

   - Make sure you're using an App Password, not your regular Gmail password
   - Verify 2FA is enabled on your Google account

2. **"Connection refused" error:**

   - Check your internet connection
   - Verify SMTP settings are correct

3. **Email not received:**
   - Check spam/junk folder
   - Verify the recipient email exists
   - Check backend logs for error messages

### Development Fallback:

If email service fails, the system will fall back to displaying the password in the API response for development purposes. This should be disabled in production.

## Security Notes

⚠️ **Important Security Considerations:**

1. **Never commit real email credentials to version control**
2. **Use environment variables for all sensitive data**
3. **In production, always send passwords via email only**
4. **Implement rate limiting for password reset requests**
5. **Consider using password reset tokens with expiration instead of generating new passwords**

## Production Recommendations

For production deployment:

1. Use a dedicated email service like SendGrid, Mailgun, or AWS SES
2. Implement proper email templates with branding
3. Add rate limiting to prevent abuse
4. Use password reset tokens instead of generating new passwords
5. Implement email verification for new accounts
6. Add email bounce handling and delivery tracking
