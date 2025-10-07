// This file provides a way of loading emails from CSV in batches to avoid memory issues
import fs from 'fs';
import { createReadStream } from 'fs';
import { createInterface } from 'readline';

class EmailBatchLoader {
    constructor(csvPath, batchSize = 10) {
        this.csvPath = csvPath;
        this.batchSize = batchSize;
        this.currentIndex = 0;
        this.emails = [];
        this.totalEmails = 0;
        this.isLoaded = false;
    }

    /**
     * Load all emails from CSV file
     * Supports two formats:
     * 1. Single line with comma-separated emails: email1@test.com,email2@test.com
     * 2. Standard CSV with header: 
     *    email
     *    email1@test.com
     *    email2@test.com
     */
    async loadEmails() {
        if (this.isLoaded) return;

        try {
            // Read the entire file content first to determine format
            const fileContent = await fs.promises.readFile(this.csvPath, 'utf-8');
            const lines = fileContent.split(/\r?\n/).map(line => line.trim()).filter(line => line);

            if (lines.length === 0) {
                throw new Error('CSV file is empty');
            }

            console.log(`📄 Analyzing CSV format...`);
            
            // Check if it's a single line with comma-separated emails
            if (lines.length === 1 && lines[0].includes(',')) {
                console.log(`📧 Detected single-line comma-separated format`);
                // Single line of comma-separated emails
                const emailCandidates = lines[0].split(',').map(email => email.trim().replace(/"/g, ''));
                
                for (const email of emailCandidates) {
                    if (this.isValidEmail(email)) {
                        this.emails.push(email);
                    } else {
                        console.log(`⚠️  Skipping invalid email: ${email}`);
                    }
                }
            } else {
                console.log(`📊 Detected standard CSV format`);
                // Standard CSV format - check if first line is a header
                let startIndex = 0;
                const firstLine = lines[0].toLowerCase();
                
                // Skip header if it contains common header terms and doesn't look like an email
                if ((firstLine.includes('email') || firstLine.includes('mail') || firstLine.includes('address')) 
                    && !this.isValidEmail(lines[0])) {
                    console.log(`📋 Skipping header line: ${lines[0]}`);
                    startIndex = 1;
                }

                // Process each line
                for (let i = startIndex; i < lines.length; i++) {
                    const line = lines[i];
                    if (line) {
                        // Extract email from first column
                        const email = line.split(',')[0].trim().replace(/"/g, '');
                        if (this.isValidEmail(email)) {
                            this.emails.push(email);
                        } else {
                            console.log(`⚠️  Skipping invalid email on line ${i + 1}: ${email}`);
                        }
                    }
                }
            }

            // Remove duplicates
            this.emails = [...new Set(this.emails)];
            
            this.totalEmails = this.emails.length;
            this.isLoaded = true;
            console.log(`✅ Loaded ${this.totalEmails} unique emails from CSV`);
            
            if (this.totalEmails === 0) {
                console.log(`❌ No valid emails found in the CSV file`);
                console.log(`📝 Expected formats:`);
                console.log(`   1. Single line: email1@test.com,email2@test.com`);
                console.log(`   2. CSV format:`);
                console.log(`      email`);
                console.log(`      email1@test.com`);
                console.log(`      email2@test.com`);
            }
        } catch (error) {
            throw new Error(`Failed to load emails from CSV: ${error.message}`);
        }
    }

    /**
     * Get the next batch of emails
     * @returns {string[]} Array of email addresses for the current batch
     */
    getNextBatch() {
        if (!this.isLoaded) {
            throw new Error('Emails not loaded. Call loadEmails() first.');
        }

        if (this.currentIndex >= this.totalEmails) {
            return []; // No more emails
        }

        const endIndex = Math.min(this.currentIndex + this.batchSize, this.totalEmails);
        const batch = this.emails.slice(this.currentIndex, endIndex);
        
        console.log(`📧 Getting batch ${Math.floor(this.currentIndex / this.batchSize) + 1}: emails ${this.currentIndex + 1}-${endIndex} of ${this.totalEmails}`);
        
        this.currentIndex = endIndex;
        return batch;
    }

    /**
     * Check if there are more emails to process
     * @returns {boolean}
     */
    hasMoreEmails() {
        return this.currentIndex < this.totalEmails;
    }

    /**
     * Reset the loader to start from beginning
     */
    reset() {
        this.currentIndex = 0;
    }

    /**
     * Get total number of emails loaded
     * @returns {number}
     */
    getTotalCount() {
        return this.totalEmails;
    }

    /**
     * Get current progress
     * @returns {object}
     */
    getProgress() {
        return {
            processed: this.currentIndex,
            total: this.totalEmails,
            remaining: this.totalEmails - this.currentIndex,
            percentComplete: Math.round((this.currentIndex / this.totalEmails) * 100)
        };
    }

    /**
     * Validate email format
     * @param {string} email 
     * @returns {boolean}
     */
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
}

export default EmailBatchLoader;