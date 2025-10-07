// This is to create the reusable configuration of mailer
import uMailer from "uncanny-mailer";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from 'url';

dotenv.config();

// Get the current directory (for ESM)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Send email using uncanny-mailer
 * @param {Object} options - Email options
 * @param {string|string[]} options.to - Recipient email(s)
 * @param {string} options.subject - Email subject
 * @param {string} options.htmlPath - Path to HTML template
 * @param {string} options.cssPath - Path to CSS file
 * @param {string} options.attachmentsPath - Path to attachments JSON
 * @param {string} options.from - Sender information
 */
export async function sendEmail({ to, subject, htmlPath, cssPath, attachmentsPath, from }) {
    // Validate required environment variables
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        throw new Error('EMAIL_USER and EMAIL_PASS environment variables are required');
    }

    const mail = {
        options: {
            htmlPath: htmlPath,
            cssPath: cssPath,
            attachmentsPath: attachmentsPath,
            from: from,
            to: to,
            subject: subject,
        },
        config: {
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        },
    };

    try {
        await uMailer(mail);
        console.log(`✅ Email sent successfully to: ${Array.isArray(to) ? to.join(', ') : to}`);
        return true;
    } catch (error) {
        console.error(`❌ Failed to send email to ${Array.isArray(to) ? to.join(', ') : to}:`, error.message);
        throw error;
    }
}

/**
 * Send emails to a batch of recipients (all recipients in one email)
 * @param {string[]} recipients - Array of recipient emails for this batch
 * @param {Object} emailConfig - Email configuration
 * @returns {Object} Results object with success/failure info
 */
export async function sendBatchEmails(recipients, emailConfig) {
    const results = {
        successful: [],
        failed: [],
        total: recipients.length
    };

    console.log(`📮 Sending batch email to ${recipients.length} recipients...`);

    try {
        // Send to all recipients in the batch as a single email
        await sendEmail({
            ...emailConfig,
            to: recipients // Pass the entire array to the 'to' field
        });
        
        // If successful, all recipients are considered successful
        results.successful = [...recipients];
        console.log(`✅ Batch email sent successfully to ${recipients.length} recipients`);
        
    } catch (error) {
        // If failed, all recipients are considered failed
        results.failed = recipients.map(email => ({ email, error: error.message }));
        console.error(`❌ Failed to send batch email: ${error.message}`);
    }

    console.log(`\n📊 Batch Summary:`);
    console.log(`✅ Successful: ${results.successful.length}`);
    console.log(`❌ Failed: ${results.failed.length}`);
    console.log(`📈 Success Rate: ${Math.round((results.successful.length / results.total) * 100)}%`);

    if (results.failed.length > 0) {
        console.log(`\n❌ Failed emails:`);
        results.failed.forEach(({ email, error }) => {
            console.log(`  - ${email}: ${error}`);
        });
    }

    return results;
}

/**
 * Validate email configuration
 * @param {Object} config - Email configuration to validate
 */
export function validateEmailConfig(config) {
    const required = ['htmlPath', 'subject', 'from'];
    const missing = required.filter(key => !config[key]);
    
    if (missing.length > 0) {
        throw new Error(`Missing required email configuration: ${missing.join(', ')}`);
    }

    // Check if files exist
    if (config.htmlPath && !fs.existsSync(config.htmlPath)) {
        throw new Error(`HTML template file not found: ${config.htmlPath}`);
    }

    if (config.cssPath && !fs.existsSync(config.cssPath)) {
        throw new Error(`CSS file not found: ${config.cssPath}`);
    }

    if (config.attachmentsPath && !fs.existsSync(config.attachmentsPath)) {
        throw new Error(`Attachments file not found: ${config.attachmentsPath}`);
    }

    return true;
}
