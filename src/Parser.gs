/**
 * Parser module for extracting invoice data from email content
 */

/**
 * Parse invoice data from email message
 * @param {GmailMessage} message - Gmail message object
 * @returns {Object} Parsed invoice data
 */
function parseInvoiceEmail(message) {
  const body = message.getPlainBody() || message.getBody().replace(/<[^>]*>/g, ' ');
  const subject = message.getSubject();
  const sender = message.getFrom();
  const date = message.getDate();
  const messageId = message.getId();

  return {
    messageId: messageId,
    date: date,
    sender: extractEmail(sender),
    senderName: extractName(sender),
    subject: subject,
    invoiceNumber: extractInvoiceNumber(body, subject),
    amount: extractAmount(body, subject),
    currency: extractCurrency(body, subject),
    rawBody: body
  };
}

/**
 * Extract email address from sender string
 * @param {string} sender - Sender string (e.g., "John Doe <john@example.com>")
 * @returns {string} Email address
 */
function extractEmail(sender) {
  const emailMatch = sender.match(/<([^>]+)>/);
  if (emailMatch) {
    return emailMatch[1];
  }
  // If no angle brackets, assume the whole string is an email
  const directEmail = sender.match(/[\w.-]+@[\w.-]+\.\w+/);
  return directEmail ? directEmail[0] : sender;
}

/**
 * Extract name from sender string
 * @param {string} sender - Sender string
 * @returns {string} Sender name
 */
function extractName(sender) {
  const nameMatch = sender.match(/^([^<]+)</);
  if (nameMatch) {
    return nameMatch[1].trim().replace(/["']/g, '');
  }
  return '';
}

/**
 * Extract invoice number from email content
 * @param {string} body - Email body
 * @param {string} subject - Email subject
 * @returns {string} Invoice number or empty string
 */
function extractInvoiceNumber(body, subject) {
  const combined = subject + '\n' + body;

  // Common invoice number patterns (ordered by specificity)
  const patterns = [
    // "Invoice Number: INV-2024-001" or "Invoice #: 12345"
    /invoice\s*(?:number|no\.?|#|id)?[:\s]*([A-Z]{0,3}[-]?\d{4,}[-]?\d*)/i,
    // "INV-2024-001" standalone pattern
    /\b(INV[-_]?\d{4}[-_]?\d{3,})\b/i,
    // "Invoice: 12345" or "Inv: 12345"
    /\b(?:invoice|inv)[:\s]+(\d{4,})\b/i,
    // "#INV12345" or "# 12345"
    /#\s*(?:INV)?[-]?(\d{4,})/i,
    // "Reference: REF-12345" or "Ref #12345"
    /\b(?:reference|ref)[\s#.:]*([A-Z]{0,3}[-]?\d{4,})/i,
    // Generic pattern: alphanumeric with dashes (e.g., "2024-INV-0042")
    /\b(\d{4}[-_][A-Z]{2,4}[-_]\d{3,})\b/i,
    // Fallback: any standalone number 5+ digits that might be invoice
    /\binvoice[^0-9]*(\d{5,})\b/i
  ];

  for (const pattern of patterns) {
    const match = combined.match(pattern);
    if (match) {
      return match[1].toUpperCase();
    }
  }

  return '';
}

/**
 * Extract monetary amount from email content
 * @param {string} body - Email body
 * @param {string} subject - Email subject
 * @returns {number|null} Amount or null if not found
 */
function extractAmount(body, subject) {
  const combined = subject + '\n' + body;

  // Amount patterns (ordered by specificity)
  const patterns = [
    // "Total: $1,234.56" or "Amount Due: $1234.56"
    /(?:total|amount\s*due|grand\s*total|balance\s*due|payment\s*due)[:\s]*[$€£¥]?\s*([\d,]+\.?\d*)/i,
    // "$1,234.56" or "€1.234,56" (European format)
    /[$€£¥]\s*([\d,]+\.?\d{0,2})\b/,
    // "1,234.56 USD" or "1234.56 EUR"
    /([\d,]+\.\d{2})\s*(?:USD|EUR|GBP|CAD|AUD)/i,
    // "Amount: 1234.56" without currency symbol
    /\bamount[:\s]*([\d,]+\.?\d{0,2})\b/i,
    // "Due: 1234.56"
    /\bdue[:\s]*([\d,]+\.?\d{0,2})\b/i
  ];

  for (const pattern of patterns) {
    const match = combined.match(pattern);
    if (match) {
      // Clean and parse the amount
      const cleanAmount = match[1].replace(/,/g, '');
      const amount = parseFloat(cleanAmount);
      if (!isNaN(amount) && amount > 0) {
        return amount;
      }
    }
  }

  return null;
}

/**
 * Extract currency from email content
 * @param {string} body - Email body
 * @param {string} subject - Email subject
 * @returns {string} Currency code or 'USD' as default
 */
function extractCurrency(body, subject) {
  const combined = subject + '\n' + body;

  // Currency symbol mapping
  const symbolMap = {
    '$': 'USD',
    '€': 'EUR',
    '£': 'GBP',
    '¥': 'JPY'
  };

  // Check for currency codes first
  const codeMatch = combined.match(/\b(USD|EUR|GBP|CAD|AUD|JPY|CHF|INR)\b/i);
  if (codeMatch) {
    return codeMatch[1].toUpperCase();
  }

  // Check for currency symbols
  for (const [symbol, code] of Object.entries(symbolMap)) {
    if (combined.includes(symbol)) {
      return code;
    }
  }

  // Default to USD
  return 'USD';
}
