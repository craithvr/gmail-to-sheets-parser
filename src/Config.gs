/**
 * Configuration for Gmail to Sheets Parser
 * Modify these values to customize behavior
 */

const CONFIG = {
  // Gmail label to search for invoices
  GMAIL_LABEL: 'INVOICES_DEMO',

  // Google Sheet settings
  SHEET_NAME: 'Invoices',

  // Column headers for the output sheet
  HEADERS: [
    'Message ID',
    'Date Received',
    'Sender',
    'Subject',
    'Invoice Number',
    'Amount',
    'Currency',
    'Processed At'
  ],

  // Set to true to log actions without writing to sheet
  DRY_RUN: false,

  // Maximum threads to process per run (to avoid timeout)
  MAX_THREADS_PER_RUN: 50,

  // Enable verbose logging
  VERBOSE_LOGGING: true
};

/**
 * Get configuration value
 * @param {string} key - Configuration key
 * @returns {*} Configuration value
 */
function getConfig(key) {
  return CONFIG[key];
}

/**
 * Check if dry run mode is enabled
 * @returns {boolean}
 */
function isDryRun() {
  return CONFIG.DRY_RUN === true;
}

/**
 * Check if verbose logging is enabled
 * @returns {boolean}
 */
function isVerbose() {
  return CONFIG.VERBOSE_LOGGING === true;
}
