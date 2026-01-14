/**
 * Sheet Writer module for Google Sheets operations
 */

/**
 * Get or create the target spreadsheet and sheet
 * @returns {Sheet} Google Sheet object
 */
function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(getConfig('SHEET_NAME'));

  if (!sheet) {
    sheet = ss.insertSheet(getConfig('SHEET_NAME'));
    initializeHeaders(sheet);
    log('Created new sheet: ' + getConfig('SHEET_NAME'));
  }

  return sheet;
}

/**
 * Initialize sheet with headers
 * @param {Sheet} sheet - Google Sheet object
 */
function initializeHeaders(sheet) {
  const headers = getConfig('HEADERS');
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setFontWeight('bold')
    .setBackground('#4285f4')
    .setFontColor('#ffffff');
  sheet.setFrozenRows(1);

  // Set column widths for better readability
  sheet.setColumnWidth(1, 120);  // Message ID
  sheet.setColumnWidth(2, 140);  // Date
  sheet.setColumnWidth(3, 200);  // Sender
  sheet.setColumnWidth(4, 300);  // Subject
  sheet.setColumnWidth(5, 120);  // Invoice Number
  sheet.setColumnWidth(6, 100);  // Amount
  sheet.setColumnWidth(7, 80);   // Currency
  sheet.setColumnWidth(8, 140);  // Processed At
}

/**
 * Get existing message IDs from sheet for de-duplication
 * @param {Sheet} sheet - Google Sheet object
 * @returns {Set<string>} Set of existing message IDs
 */
function getExistingMessageIds(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return new Set();
  }

  const messageIdColumn = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  return new Set(messageIdColumn.flat().filter(id => id));
}

/**
 * Write invoice data to sheet with de-duplication
 * @param {Sheet} sheet - Google Sheet object
 * @param {Object} invoiceData - Parsed invoice data
 * @param {Set<string>} existingIds - Set of existing message IDs
 * @returns {boolean} True if row was written, false if duplicate
 */
function writeInvoiceRow(sheet, invoiceData, existingIds) {
  // Check for duplicate
  if (existingIds.has(invoiceData.messageId)) {
    log('Skipping duplicate: ' + invoiceData.messageId, true);
    return false;
  }

  const row = [
    invoiceData.messageId,
    formatDate(invoiceData.date),
    invoiceData.sender,
    invoiceData.subject,
    invoiceData.invoiceNumber || 'N/A',
    invoiceData.amount || 'N/A',
    invoiceData.currency,
    formatDate(new Date())
  ];

  if (isDryRun()) {
    log('[DRY RUN] Would write row: ' + JSON.stringify(row));
    return true;
  }

  const lastRow = sheet.getLastRow();
  sheet.getRange(lastRow + 1, 1, 1, row.length).setValues([row]);

  // Format amount column as currency if it's a number
  if (typeof invoiceData.amount === 'number') {
    sheet.getRange(lastRow + 1, 6).setNumberFormat('$#,##0.00');
  }

  existingIds.add(invoiceData.messageId);
  return true;
}

/**
 * Format date for display
 * @param {Date} date - Date object
 * @returns {string} Formatted date string
 */
function formatDate(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
}

/**
 * Get processing statistics from sheet
 * @param {Sheet} sheet - Google Sheet object
 * @returns {Object} Statistics object
 */
function getSheetStats(sheet) {
  const lastRow = sheet.getLastRow();
  const dataRows = Math.max(0, lastRow - 1);

  let totalAmount = 0;
  if (dataRows > 0) {
    const amounts = sheet.getRange(2, 6, dataRows, 1).getValues();
    amounts.forEach(row => {
      if (typeof row[0] === 'number') {
        totalAmount += row[0];
      }
    });
  }

  return {
    totalRows: dataRows,
    totalAmount: totalAmount
  };
}
