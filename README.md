# Gmail to Sheets Parser

A Google Apps Script solution that automatically reads invoice emails from Gmail and extracts key data into a Google Sheet.

## Overview

This project provides an automated way to:
- Read Gmail threads labeled with `INVOICES_DEMO`
- Parse invoice details (sender, subject, date, amount, invoice number) using robust regex patterns
- Write extracted data to a Google Sheet with automatic de-duplication
- Support multiple currency formats (USD, EUR, GBP, etc.)
- Run on-demand or via scheduled triggers

## Features

- **Smart Parsing**: Extracts invoice numbers, amounts, and currencies from various email formats
- **De-duplication**: Uses Gmail message IDs to prevent duplicate entries
- **Dry-Run Mode**: Test parsing without writing to the sheet
- **Logging**: Detailed console logs for debugging and monitoring
- **Custom Menu**: Easy-to-use menu in Google Sheets
- **Trigger Support**: Can run automatically on a schedule

## Project Structure

```
gmail-to-sheets-parser/
├── src/
│   ├── Code.gs          # Main entry point and menu functions
│   ├── Config.gs        # Configuration settings
│   ├── Parser.gs        # Email parsing logic with regex
│   └── SheetWriter.gs   # Google Sheets operations
├── samples/
│   ├── invoice-email-1.txt          # Standard US invoice
│   ├── invoice-email-2.txt          # Hosting service invoice
│   ├── invoice-email-3.txt          # Design agency receipt
│   └── invoice-email-4-european.txt # European format (EUR)
├── README.md
└── LICENSE
```

## Setup Instructions

### Step 1: Create a Google Sheet

1. Go to [Google Sheets](https://sheets.google.com) and create a new spreadsheet
2. Name it something like "Invoice Tracker"

### Step 2: Open Apps Script Editor

1. In your Google Sheet, go to **Extensions > Apps Script**
2. This opens the Apps Script editor

### Step 3: Add the Script Files

1. Delete any existing code in `Code.gs`
2. Copy the contents of each file from `src/` into the Apps Script editor:
   - Rename `Code.gs` or create files matching the names in `src/`
   - To create a new file: Click **+** next to "Files" and select "Script"
   - Copy-paste the contents of each `.gs` file

The file structure in Apps Script should be:
```
├── Code.gs
├── Config.gs
├── Parser.gs
└── SheetWriter.gs
```

### Step 4: Create the Gmail Label

1. Go to [Gmail](https://mail.google.com)
2. In the left sidebar, scroll down and click **+ Create new label**
3. Name it exactly: `INVOICES_DEMO`
4. Click **Create**

Alternatively, run `initialSetup()` from the Apps Script editor to create the label automatically.

### Step 5: Authorize the Script

1. In the Apps Script editor, select `initialSetup` from the function dropdown
2. Click **Run**
3. Click **Review Permissions** when prompted
4. Select your Google account
5. Click **Advanced** > **Go to [project name] (unsafe)**
6. Click **Allow**

### Step 6: Label Some Test Emails

1. In Gmail, find some invoice emails (or forward the samples to yourself)
2. Select the emails
3. Click the label icon and apply `INVOICES_DEMO`

### Step 7: Run the Parser

1. Go back to your Google Sheet
2. Refresh the page to load the custom menu
3. Click **Invoice Parser > Process Invoices**
4. Check the "Invoices" sheet for extracted data

## Usage

### Manual Processing

From the Google Sheet menu:
- **Invoice Parser > Process Invoices** - Process all labeled emails
- **Invoice Parser > Dry Run (Test)** - Preview what would be extracted without writing
- **Invoice Parser > Clear & Reprocess** - Delete all data and reprocess from scratch
- **Invoice Parser > View Statistics** - Show total records and amounts

### Automated Processing (Triggers)

To run automatically every hour:

1. In Apps Script, go to **Triggers** (clock icon in left sidebar)
2. Click **+ Add Trigger**
3. Configure:
   - Function: `processInvoices`
   - Event source: Time-driven
   - Type: Hour timer
   - Interval: Every hour
4. Click **Save**

Or run `createTimeTrigger(1)` from the script to set up a 1-hour trigger programmatically.

## Configuration

Edit `Config.gs` to customize:

```javascript
const CONFIG = {
  GMAIL_LABEL: 'INVOICES_DEMO',  // Gmail label to search
  SHEET_NAME: 'Invoices',        // Output sheet name
  DRY_RUN: false,                // Set true to test without writing
  MAX_THREADS_PER_RUN: 50,       // Limit threads per execution
  VERBOSE_LOGGING: true          // Enable detailed logs
};
```

## Output Format

The script creates a sheet with these columns:

| Column | Description |
|--------|-------------|
| Message ID | Unique Gmail message identifier (used for de-duplication) |
| Date Received | When the email was received |
| Sender | Email address of the sender |
| Subject | Email subject line |
| Invoice Number | Extracted invoice/reference number |
| Amount | Extracted monetary amount |
| Currency | Detected currency (USD, EUR, etc.) |
| Processed At | When the row was added |

## Supported Invoice Formats

The parser handles various invoice number formats:
- `Invoice #INV-2024-001`
- `Invoice Number: 12345`
- `Ref: REF-78542`
- `Invoice No. 2024-DSP-0891`

And amount formats:
- `$1,234.56`
- `Total: $299.00`
- `Amount Due: €4.998,00`
- `1234.56 USD`

## Acceptance Test Checklist

Use this checklist to verify the installation works correctly:

- [ ] **Setup**
  - [ ] Created new Google Sheet
  - [ ] Installed all 4 script files in Apps Script
  - [ ] Created `INVOICES_DEMO` label in Gmail
  - [ ] Authorized the script successfully

- [ ] **Basic Functionality**
  - [ ] Custom menu "Invoice Parser" appears in Google Sheets
  - [ ] `initialSetup()` runs without errors
  - [ ] "Invoices" sheet is created with headers

- [ ] **Email Processing**
  - [ ] Applied label to at least 3 test emails
  - [ ] "Dry Run" shows extracted data in logs (View > Logs)
  - [ ] "Process Invoices" writes rows to sheet
  - [ ] No duplicate rows on second run

- [ ] **Data Extraction**
  - [ ] Invoice numbers extracted correctly
  - [ ] Amounts parsed as numbers (not text)
  - [ ] Dates formatted properly
  - [ ] Currency detected (USD, EUR, etc.)

- [ ] **Edge Cases**
  - [ ] European format emails (€) parsed correctly
  - [ ] Emails without invoice numbers show "N/A"
  - [ ] Emails without amounts show "N/A"
  - [ ] Very long subjects don't break the sheet

- [ ] **Automation (Optional)**
  - [ ] Time trigger created successfully
  - [ ] Script runs on schedule without errors

## Troubleshooting

### "Label not found" error
Ensure the Gmail label exists and matches `INVOICES_DEMO` exactly (case-sensitive).

### No data extracted
- Check that emails are text-based (HTML-only emails may have parsing issues)
- Review the logs: **View > Logs** in Apps Script
- Ensure emails contain recognizable invoice patterns

### Permission errors
Re-run authorization by selecting `initialSetup` and clicking Run.

### Script timeout
If processing many emails, reduce `MAX_THREADS_PER_RUN` in Config.gs.

## Sample Emails

The `/samples` directory contains example invoice emails for testing:

1. **invoice-email-1.txt** - Standard US SaaS subscription invoice
2. **invoice-email-2.txt** - Cloud hosting monthly bill
3. **invoice-email-3.txt** - Design agency project milestone
4. **invoice-email-4-european.txt** - German invoice with EUR currency

Forward these to yourself and apply the `INVOICES_DEMO` label to test.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
