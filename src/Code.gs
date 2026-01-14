/**
 * Gmail to Sheets Parser
 *
 * Reads Gmail threads with a specific label, extracts invoice information,
 * and writes to a Google Sheet with de-duplication.
 *
 * @author Gmail-to-Sheets-Parser
 * @version 1.0.0
 */

/**
 * Main entry point - Process invoices from Gmail
 * Can be triggered manually or via time-based trigger
 */
function processInvoices() {
  log('=== Starting Invoice Processing ===');
  log('Mode: ' + (isDryRun() ? 'DRY RUN' : 'LIVE'));

  const label = getConfig('GMAIL_LABEL');
  const maxThreads = getConfig('MAX_THREADS_PER_RUN');

  // Get Gmail label
  const gmailLabel = GmailApp.getUserLabelByName(label);
  if (!gmailLabel) {
    log('ERROR: Label "' + label + '" not found. Please create it first.');
    return {
      success: false,
      error: 'Label not found: ' + label
    };
  }

  // Get threads with the label
  const threads = gmailLabel.getThreads(0, maxThreads);
  log('Found ' + threads.length + ' thread(s) with label "' + label + '"');

  if (threads.length === 0) {
    log('No threads to process.');
    return {
      success: true,
      processed: 0,
      skipped: 0
    };
  }

  // Get or create sheet
  const sheet = getOrCreateSheet();
  const existingIds = getExistingMessageIds(sheet);
  log('Existing records in sheet: ' + existingIds.size);

  let processed = 0;
  let skipped = 0;
  let errors = 0;

  // Process each thread
  for (const thread of threads) {
    const messages = thread.getMessages();

    for (const message of messages) {
      try {
        const invoiceData = parseInvoiceEmail(message);

        if (writeInvoiceRow(sheet, invoiceData, existingIds)) {
          processed++;
          log('Processed: ' + invoiceData.subject, true);
        } else {
          skipped++;
        }
      } catch (error) {
        errors++;
        log('ERROR processing message: ' + error.message);
      }
    }
  }

  // Get final stats
  const stats = getSheetStats(sheet);

  log('=== Processing Complete ===');
  log('Processed: ' + processed + ' | Skipped (duplicates): ' + skipped + ' | Errors: ' + errors);
  log('Total records in sheet: ' + stats.totalRows);
  log('Total amount: $' + stats.totalAmount.toFixed(2));

  return {
    success: true,
    processed: processed,
    skipped: skipped,
    errors: errors,
    totalRecords: stats.totalRows,
    totalAmount: stats.totalAmount
  };
}

/**
 * Run in dry-run mode (no writes to sheet)
 * Useful for testing without making changes
 */
function processInvoicesDryRun() {
  // Temporarily enable dry run
  CONFIG.DRY_RUN = true;

  try {
    const result = processInvoices();
    return result;
  } finally {
    // Restore original setting
    CONFIG.DRY_RUN = false;
  }
}

/**
 * Manual trigger to clear all data and reprocess
 * WARNING: This will delete all existing data!
 */
function clearAndReprocess() {
  const ui = SpreadsheetApp.getUi();
  const response = ui.alert(
    'Confirm Clear & Reprocess',
    'This will delete all existing invoice data and reprocess from Gmail. Continue?',
    ui.ButtonSet.YES_NO
  );

  if (response !== ui.Button.YES) {
    log('Clear and reprocess cancelled by user.');
    return;
  }

  const sheet = getOrCreateSheet();
  const lastRow = sheet.getLastRow();

  if (lastRow > 1) {
    sheet.deleteRows(2, lastRow - 1);
    log('Cleared ' + (lastRow - 1) + ' rows from sheet.');
  }

  processInvoices();
}

/**
 * Create custom menu when spreadsheet opens
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('📧 Invoice Parser')
    .addItem('Process Invoices', 'processInvoices')
    .addItem('Dry Run (Test)', 'processInvoicesDryRun')
    .addSeparator()
    .addItem('Clear & Reprocess', 'clearAndReprocess')
    .addItem('View Statistics', 'showStatistics')
    .addToUi();
}

/**
 * Show processing statistics in a dialog
 */
function showStatistics() {
  const sheet = getOrCreateSheet();
  const stats = getSheetStats(sheet);

  const message =
    'Total Records: ' + stats.totalRows + '\n' +
    'Total Amount: $' + stats.totalAmount.toFixed(2);

  SpreadsheetApp.getUi().alert('Invoice Statistics', message, SpreadsheetApp.getUi().ButtonSet.OK);
}

/**
 * Logging utility
 * @param {string} message - Message to log
 * @param {boolean} verboseOnly - Only log if verbose mode is enabled
 */
function log(message, verboseOnly = false) {
  if (verboseOnly && !isVerbose()) {
    return;
  }
  console.log('[InvoiceParser] ' + message);
}

/**
 * Setup function - creates necessary label if it doesn't exist
 * Run this once during initial setup
 */
function initialSetup() {
  const labelName = getConfig('GMAIL_LABEL');

  let label = GmailApp.getUserLabelByName(labelName);
  if (!label) {
    label = GmailApp.createLabel(labelName);
    log('Created Gmail label: ' + labelName);
  } else {
    log('Gmail label already exists: ' + labelName);
  }

  // Create sheet with headers
  const sheet = getOrCreateSheet();
  log('Sheet ready: ' + getConfig('SHEET_NAME'));

  SpreadsheetApp.getUi().alert(
    'Setup Complete',
    'Gmail label "' + labelName + '" and sheet "' + getConfig('SHEET_NAME') + '" are ready.\n\n' +
    'Next steps:\n' +
    '1. Apply the label to invoice emails in Gmail\n' +
    '2. Run "Process Invoices" from the menu\n' +
    '3. (Optional) Set up a time-based trigger for automation',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

/**
 * Create a time-based trigger to run automatically
 * @param {number} hours - Interval in hours (default: 1)
 */
function createTimeTrigger(hours = 1) {
  // Remove existing triggers for this function
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === 'processInvoices') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  // Create new trigger
  ScriptApp.newTrigger('processInvoices')
    .timeBased()
    .everyHours(hours)
    .create();

  log('Created time trigger: every ' + hours + ' hour(s)');
}

/**
 * Remove all triggers for this script
 */
function removeAllTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    ScriptApp.deleteTrigger(trigger);
  });
  log('Removed ' + triggers.length + ' trigger(s)');
}
