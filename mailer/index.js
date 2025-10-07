// Excalibur '25 Mass Mailer
// This is the main orchestration file where users can customize all email parameters

import { fileURLToPath } from 'url';
import path from 'path';
import EmailBatchLoader from './src/emailLoader.js';
import { sendBatchEmails, validateEmailConfig } from './src/config.js';

// Get the current directory (for ESM)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================
// 🎯 USER CUSTOMIZATION SECTION
// ============================================
// Modify these settings according to your needs

const EMAIL_CONFIG = {
    // 📧 EMAIL CONTENT SETTINGS
    subject: "Invitation to Excalibur '25 - Technical Excellence Awaits!",
    from: '"Excalibur \'25 Organizing Committee" <technobyte@nitkkr.ac.in>', // Replace with your email
    
    // 📁 FILE PATHS (relative to this file)
    htmlPath: path.resolve(__dirname, "Content/excalibur.html"),
    cssPath: path.resolve(__dirname, "Content/excalibur.css"),
    attachmentsPath: path.resolve(__dirname, "Content/attachment_excalibur.json"),
    
    // 📊 CSV EMAIL LIST
    csvPath: path.resolve(__dirname, "../RollSheets/sample.csv"), // Path to your CSV file with emails
};
console.log("Resolved CSV Path:", EMAIL_CONFIG.csvPath);

const MAILING_SETTINGS = {
    // 📦 BATCH PROCESSING
    batchSize: 10,          // Number of recipients per batch (all receive the same email)
    delayBetweenBatches: 5000, // Delay in milliseconds between batches (5 seconds)
    
    // 🔄 EXECUTION CONTROL
    maxBatches: 0,          // Maximum number of batches to send (0 = unlimited)
    dryRun: false,          // Set to true to test without actually sending emails
    
    // 📈 PROGRESS REPORTING
    showProgress: true,     // Show detailed progress information
    showBatchSummary: true, // Show summary after each batch
};

// ============================================
// 🚀 MAIN EXECUTION FUNCTION
// ============================================

async function main() {
    console.log("🎯 Excalibur '25 Mass Mailer Started");
    console.log("=====================================\n");

    try {
        // Validate email configuration
        console.log("🔍 Validating email configuration...");
        validateEmailConfig(EMAIL_CONFIG);
        console.log("✅ Email configuration is valid\n");

        // Initialize email loader
        console.log("📚 Initializing email loader...");
        const emailLoader = new EmailBatchLoader(EMAIL_CONFIG.csvPath, MAILING_SETTINGS.batchSize);
        
        // Load emails from CSV
        console.log("📥 Loading emails from CSV...");
        await emailLoader.loadEmails();
        
        if (emailLoader.getTotalCount() === 0) {
            console.log("❌ No valid emails found in CSV file");
            return;
        }

        console.log(`📊 Total emails to process: ${emailLoader.getTotalCount()}`);
        
        if (MAILING_SETTINGS.dryRun) {
            console.log("🧪 DRY RUN MODE - No emails will actually be sent\n");
        }

        // Process emails in batches
        let batchNumber = 0;
        let totalSent = 0;
        let totalFailed = 0;

        while (emailLoader.hasMoreEmails()) {
            batchNumber++;
            
            // Check if we've reached the maximum number of batches
            if (MAILING_SETTINGS.maxBatches > 0 && batchNumber > MAILING_SETTINGS.maxBatches) {
                console.log(`⏹️ Reached maximum batch limit (${MAILING_SETTINGS.maxBatches})`);
                break;
            }

            // Get next batch of emails
            const batch = emailLoader.getNextBatch();
            
            if (batch.length === 0) {
                break;
            }

            console.log(`\n📦 Processing Batch ${batchNumber}`);
            console.log(`📧 Emails in this batch: ${batch.length}`);

            if (MAILING_SETTINGS.showProgress) {
                const progress = emailLoader.getProgress();
                console.log(`📈 Progress: ${progress.processed}/${progress.total} (${progress.percentComplete}%)`);
                console.log(`⏳ Remaining: ${progress.remaining} emails`);
            }

            if (!MAILING_SETTINGS.dryRun) {
                // Send emails to the batch (all recipients in one email)
                const results = await sendBatchEmails(
                    batch,
                    EMAIL_CONFIG
                );

                totalSent += results.successful.length;
                totalFailed += results.failed.length;

                if (MAILING_SETTINGS.showBatchSummary) {
                    console.log(`\n📊 Batch ${batchNumber} Summary:`);
                    console.log(`✅ Sent to: ${results.successful.length} recipients`);
                    console.log(`❌ Failed: ${results.failed.length} recipients`);
                    console.log(`📈 Batch Success Rate: ${Math.round((results.successful.length / batch.length) * 100)}%`);
                }

                // Delay between batches (if not the last batch)
                if (emailLoader.hasMoreEmails() && MAILING_SETTINGS.delayBetweenBatches > 0) {
                    console.log(`\n⏳ Waiting ${MAILING_SETTINGS.delayBetweenBatches}ms before next batch...`);
                    await new Promise(resolve => setTimeout(resolve, MAILING_SETTINGS.delayBetweenBatches));
                }
            } else {
                console.log(`🧪 DRY RUN: Would send batch email to:`);
                batch.forEach(email => console.log(`  - ${email}`));
                totalSent += batch.length; // For dry run statistics
            }
        }

        // Final summary
        console.log("\n" + "=".repeat(50));
        console.log("🏁 FINAL SUMMARY");
        console.log("=".repeat(50));
        console.log(`📦 Total Batches Processed: ${batchNumber}`);
        console.log(`📧 Total Emails Processed: ${totalSent + totalFailed}`);
        console.log(`✅ Successfully Sent: ${totalSent}`);
        console.log(`❌ Failed: ${totalFailed}`);
        
        if (!MAILING_SETTINGS.dryRun && (totalSent + totalFailed) > 0) {
            console.log(`📈 Overall Success Rate: ${Math.round((totalSent / (totalSent + totalFailed)) * 100)}%`);
        }
        
        if (MAILING_SETTINGS.dryRun) {
            console.log("🧪 This was a dry run - no emails were actually sent");
        }
        
        console.log("\n🎉 Excalibur '25 Mass Mailer Completed!");

    } catch (error) {
        console.error("\n❌ Error in main execution:", error.message);
        console.error("Stack trace:", error.stack);
        process.exit(1);
    }
}

// ============================================
// 🛠️ UTILITY FUNCTIONS
// ============================================

/**
 * Display current configuration
 */
function showConfiguration() {
    console.log("📋 Current Configuration:");
    console.log("========================");
    console.log(`Subject: ${EMAIL_CONFIG.subject}`);
    console.log(`From: ${EMAIL_CONFIG.from}`);
    console.log(`HTML Template: ${EMAIL_CONFIG.htmlPath}`);
    console.log(`CSS File: ${EMAIL_CONFIG.cssPath}`);
    console.log(`Attachments: ${EMAIL_CONFIG.attachmentsPath}`);
    console.log(`CSV File: ${EMAIL_CONFIG.csvPath}`);
    console.log(`Batch Size: ${MAILING_SETTINGS.batchSize} recipients per batch`);
    console.log(`Delay Between Batches: ${MAILING_SETTINGS.delayBetweenBatches}ms`);
    console.log(`Max Batches: ${MAILING_SETTINGS.maxBatches === 0 ? 'Unlimited' : MAILING_SETTINGS.maxBatches}`);
    console.log(`Dry Run: ${MAILING_SETTINGS.dryRun ? 'Yes' : 'No'}`);
    console.log("========================\n");
}

/**
 * Handle command line arguments
 */
function handleCommandLineArgs() {
    const args = process.argv.slice(2);
    
    if (args.includes('--help') || args.includes('-h')) {
        console.log(`
Excalibur '25 Mass Mailer
==========================

Usage: node index.js [options]

Options:
  --help, -h          Show this help message
  --config, -c        Show current configuration
  --dry-run          Run without sending emails (test mode)
  --batch-size <n>   Set batch size (default: ${MAILING_SETTINGS.batchSize})
  --max-batches <n>  Set maximum number of batches (default: unlimited)

Examples:
  node index.js                    # Run with default settings
  node index.js --dry-run         # Test without sending emails
  node index.js --batch-size 5    # Send 5 emails per batch
  node index.js --max-batches 3   # Send only 3 batches

Environment Variables Required:
  EMAIL_USER - Your Gmail address
  EMAIL_PASS - Your Gmail app password
        `);
        process.exit(0);
    }
    
    if (args.includes('--config') || args.includes('-c')) {
        showConfiguration();
        process.exit(0);
    }
    
    if (args.includes('--dry-run')) {
        MAILING_SETTINGS.dryRun = true;
        console.log("🧪 Dry run mode enabled");
    }
    
    const batchSizeIndex = args.indexOf('--batch-size');
    if (batchSizeIndex !== -1 && args[batchSizeIndex + 1]) {
        const newBatchSize = parseInt(args[batchSizeIndex + 1]);
        if (!isNaN(newBatchSize) && newBatchSize > 0) {
            MAILING_SETTINGS.batchSize = newBatchSize;
            console.log(`📦 Batch size set to: ${newBatchSize}`);
        }
    }
    
    const maxBatchesIndex = args.indexOf('--max-batches');
    if (maxBatchesIndex !== -1 && args[maxBatchesIndex + 1]) {
        const newMaxBatches = parseInt(args[maxBatchesIndex + 1]);
        if (!isNaN(newMaxBatches) && newMaxBatches >= 0) {
            MAILING_SETTINGS.maxBatches = newMaxBatches;
            console.log(`🔢 Max batches set to: ${newMaxBatches === 0 ? 'Unlimited' : newMaxBatches}`);
        }
    }
}

// ============================================
// 🎬 SCRIPT EXECUTION
// ============================================

// Handle command line arguments
handleCommandLineArgs();

// Start the mailer
main().catch(error => {
    console.error("💥 Unhandled error:", error);
    process.exit(1);
});