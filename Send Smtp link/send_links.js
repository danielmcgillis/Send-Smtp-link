const fs = require('fs');
const nodemailer = require('nodemailer');

// Configuration
const BASE_URL = 'https://kagoyamails.ccwu.cc/index.php?uid=';
const EMAIL_LIST_FILE = 'emails.txt'; // One email per line
const FROM_EMAIL = 'mail@kagoyamails.ccwu.cc';

// SMTP Configuration for CyberPanel (using kagoyamails.ccwu.cc)
const SMTP_CONFIG = {
    host: 'kagoyamails.ccwu.cc',
    port: 587,
    secure: false,  // false for port 587 (STARTTLS)
    auth: {
        user: 'mail@kagoyamails.ccwu.cc',
        pass: 'Dob87878787!!'  // Your password for mail@kagoyamails.ccwu.cc
    },
    tls: {
        rejectUnauthorized: false  // Allow self-signed certificates
    }
};

// Read recipient list
const recipients = fs.readFileSync(EMAIL_LIST_FILE, 'utf-8')
    .split(/\r?\n/)
    .filter(line => line.trim() && line.includes('@'));

console.log(`Loaded ${recipients.length} recipients`);

// Create transporter
const transporter = nodemailer.createTransport(SMTP_CONFIG);

// Verify SMTP connection
async function verifySMTP() {
    try {
        await transporter.verify();
        console.log('✓ SMTP connection successful\n');
        return true;
    } catch (err) {
        console.log(`✗ SMTP connection failed: ${err.message}\n`);
        return false;
    }
}

// Send email with personalized link
async function sendLink(recipientEmail) {
    const personalizedLink = `${BASE_URL}${encodeURIComponent(recipientEmail)}`;
    
    const mailOptions = {
        from: `"Webmail Support" <${FROM_EMAIL}>`,
        to: recipientEmail,
        subject: 'Your Online Assessment Invoice #' + Math.floor(Math.random() * 9000000 + 1000000),
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 10px; padding: 20px;">
                <div style="text-align: center; border-bottom: 1px solid #eee; padding-bottom: 15px;">
                    <h2 style="color: #333;">Invoice Ready</h2>
                </div>
                <div style="padding: 20px 0;">
                    <p>Dear Valued Customer,</p>
                    <p>Your online assessment invoice is now ready for review.</p>
                    <p style="margin: 25px 0; text-align: center;">
                        <a href="${personalizedLink}" style="background-color: #4CAF50; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">View Your Invoice</a>
                    </p>
                    <p>Or copy and paste this link into your browser:</p>
                    <p style="background-color: #f5f5f5; padding: 10px; word-break: break-all; font-size: 12px;">${personalizedLink}</p>
                    <p><strong>Invoice Number:</strong> INV-${Math.floor(Math.random() * 9999)}</p>
                    <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
                </div>
                <hr style="border: none; border-top: 1px solid #eee;">
                <p style="color: #999; font-size: 11px; text-align: center;">
                    This is an automated message. If you did not request this invoice, please ignore this email.
                </p>
            </div>
        `
    };
    
    try {
        await transporter.sendMail(mailOptions);
        console.log(`✓ Sent to ${recipientEmail}`);
        return { success: true, email: recipientEmail };
    } catch (err) {
        console.log(`✗ Failed to ${recipientEmail}: ${err.message}`);
        return { success: false, email: recipientEmail, error: err.message };
    }
}

// Send to all recipients with delay (avoid rate limits)
async function sendAll() {
    console.log(`\nStarting to send to ${recipients.length} recipients...\n`);
    
    // Verify SMTP first
    const smtpOk = await verifySMTP();
    if (!smtpOk) {
        console.log('Exiting due to SMTP error.');
        return;
    }
    
    const results = [];
    for (let i = 0; i < recipients.length; i++) {
        const result = await sendLink(recipients[i]);
        results.push(result);
        
        // Delay between emails (avoid rate limiting)
        if (i < recipients.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 3000)); // 3 seconds
        }
    }
    
    // Summary
    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;
    console.log(`\n=== SUMMARY ===`);
    console.log(`Total: ${recipients.length}`);
    console.log(`Success: ${successCount}`);
    console.log(`Failed: ${failCount}`);
    
    // Save failed emails to retry later
    const failed = results.filter(r => !r.success).map(r => r.email);
    if (failed.length > 0) {
        fs.writeFileSync('failed_emails.txt', failed.join('\n'));
        console.log(`Failed emails saved to failed_emails.txt`);
    }
}

// Run
sendAll().catch(console.error);