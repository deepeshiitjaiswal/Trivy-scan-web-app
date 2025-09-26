# PDF Export Setup Guide

## Current Status
The PDF export functionality is partially implemented. The API endpoint exists at `/api/export/pdf` but currently returns a "not fully implemented" error.

## To Enable Full PDF Export

### Option 1: Using Puppeteer (Recommended)

1. **Install Puppeteer:**
   ```bash
   npm install puppeteer
   ```

2. **Update server.js** to replace the PDF endpoint with this implementation:

```javascript
const puppeteer = require('puppeteer');

app.post('/api/export/pdf', async (req, res) => {
  try {
    const reportData = req.body;
    
    if (!reportData || !reportData.imageName) {
      return res.status(400).json({ error: 'Report data with image name is required' });
    }
    
    // Generate HTML content
    const htmlContent = generatePdfHtmlContent(reportData);
    
    // Launch puppeteer
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    
    // Set content and generate PDF
    await page.setContent(htmlContent);
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '20mm',
        bottom: '20mm',
        left: '20mm'
      }
    });
    
    await browser.close();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="trivy-report-${reportData.imageName.replace(/[\/:]/g, '_')}-${Date.now()}.pdf"`);
    
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: `Failed to generate PDF: ${error.message}` });
  }
});
```

### Option 2: Using PDFKit

1. **Install PDFKit:**
   ```bash
   npm install pdfkit
   ```

2. **Implement PDF generation** with PDFKit for more control over the layout.

### Option 3: Using html-pdf

1. **Install html-pdf:**
   ```bash
   npm install html-pdf
   ```

2. **Simple implementation** for basic PDF generation.

## Current Workaround

Until full PDF export is implemented:
1. Use the **"Export Report"** button for JSON format
2. Copy scan results manually from the UI
3. Use browser's print function (Ctrl+P) to save as PDF

## Benefits of Full Implementation

- Professional PDF reports
- Better formatting and styling
- Embedded charts and graphs
- Company branding support
- Email-ready attachments