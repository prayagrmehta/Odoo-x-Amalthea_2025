const express = require("express");
const multer = require("multer");
const Tesseract = require("tesseract.js");
const path = require("path");
const fs = require("fs");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || "uploads/receipts";

    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "receipt-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only image files are allowed (JPEG, PNG, GIF, PDF)"));
    }
  },
});

// Helper function to extract receipt data from OCR text
const extractReceiptData = (text) => {
  const data = {
    amount: null,
    date: null,
    merchant: null,
    description: null,
    currency: null,
  };

  console.log("OCR Text:", text); // Debug log

  // Extract amount and currency (improved pattern)
  const amountPatterns = [
    // Currency symbol followed by amount
    /[\$₹€£¥]\s*(\d+(?:[.,]\d{1,3})*(?:[.,]\d{2})?)/g,
    // Amount followed by currency code
    /(\d+(?:[.,]\d{1,3})*(?:[.,]\d{2})?)\s*(?:USD|INR|EUR|GBP|JPY|CAD|AUD)/gi,
    // Common words followed by amount
    /(?:total|amount|sum|pay|due)[:\s]*[\$₹€£¥]?\s*(\d+(?:[.,]\d{1,3})*(?:[.,]\d{2})?)/gi,
    // Just numbers with decimal (as fallback)
    /(\d+\.\d{2})/g
  ];

  for (const pattern of amountPatterns) {
    const matches = text.match(pattern);
    if (matches && matches.length > 0) {
      const numberMatch = matches[0].match(/(\d+(?:[.,]\d{1,3})*(?:[.,]\d{2})?)/);
      if (numberMatch) {
        data.amount = parseFloat(numberMatch[1].replace(/,/g, ""));
        
        // Extract currency
        if (matches[0].includes('$') || matches[0].includes('USD')) data.currency = 'USD';
        else if (matches[0].includes('₹') || matches[0].includes('INR')) data.currency = 'INR';
        else if (matches[0].includes('€') || matches[0].includes('EUR')) data.currency = 'EUR';
        else if (matches[0].includes('£') || matches[0].includes('GBP')) data.currency = 'GBP';
        else if (matches[0].includes('¥') || matches[0].includes('JPY')) data.currency = 'JPY';
        else if (matches[0].includes('CAD')) data.currency = 'CAD';
        else if (matches[0].includes('AUD')) data.currency = 'AUD';
        else data.currency = 'USD'; // Default
        
        break;
      }
    }
  }

  // Extract date (improved patterns)
  const datePatterns = [
    // DD/MM/YYYY or MM/DD/YYYY
    /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/g,
    // YYYY-MM-DD
    /(\d{4}[-/]\d{1,2}[-/]\d{1,2})/g,
    // Month DD, YYYY
    /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/gi,
    // DD Month YYYY
    /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})/gi
  ];

  for (const pattern of datePatterns) {
    const dateMatch = text.match(pattern);
    if (dateMatch && dateMatch.length > 0) {
      data.date = dateMatch[0];
      break;
    }
  }

  // Extract merchant (improved logic)
  const lines = text.split("\n").filter((line) => line.trim().length > 2);
  
  // Look for common merchant indicators
  const merchantPatterns = [
    /merchant[:\s]+([^\n]+)/gi,
    /store[:\s]+([^\n]+)/gi,
    /business[:\s]+([^\n]+)/gi,
    /company[:\s]+([^\n]+)/gi
  ];

  for (const pattern of merchantPatterns) {
    const merchantMatch = text.match(pattern);
    if (merchantMatch && merchantMatch.length > 0) {
      data.merchant = merchantMatch[0].replace(/(?:merchant|store|business|company)[:\s]+/gi, "").trim();
      break;
    }
  }

  // If no merchant pattern found, use first meaningful line
  if (!data.merchant && lines.length > 0) {
    // Skip lines that are just numbers, dates, or very short
    for (const line of lines) {
      const cleanLine = line.trim();
      if (cleanLine.length > 3 && 
          !cleanLine.match(/^\d+$/) && 
          !cleanLine.match(/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/) &&
          !cleanLine.match(/^[\$₹€£¥]\d/) &&
          !cleanLine.toLowerCase().includes('receipt') &&
          !cleanLine.toLowerCase().includes('transaction')) {
        data.merchant = cleanLine;
        break;
      }
    }
  }

  // Extract description (combine relevant lines, skip amount and merchant lines)
  const descriptionLines = lines
    .filter(line => {
      const l = line.trim().toLowerCase();
      return l.length > 3 && 
             l !== data.merchant?.toLowerCase() &&
             !l.match(/^[\$₹€£¥]\d/) &&
             !l.match(/^\d+[-/]\d+[-/]\d+/) &&
             !l.includes('total') &&
             !l.includes('amount') &&
             !l.includes('tax');
    })
    .slice(0, 3); // Take first 3 relevant lines

  data.description = descriptionLines.join(" ").trim() || "Receipt expense";

  console.log("Extracted data:", data); // Debug log
  return data;
};

// OCR receipt endpoint
router.post(
  "/receipt",
  authenticateToken,
  upload.single("receipt"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const imagePath = req.file.path;

      // Perform OCR
      const {
        data: { text },
      } = await Tesseract.recognize(imagePath, "eng", {
        logger: (m) => console.log(m),
      });

      // Extract structured data from OCR text
      const extractedData = extractReceiptData(text);

      res.json({
        message: "Receipt processed successfully",
        filePath: imagePath,
        rawText: text,
        extractedData,
      });
    } catch (error) {
      console.error("OCR processing error:", error);
      res.status(500).json({ error: "Failed to process receipt" });
    }
  }
);

// Upload receipt without OCR (just save file)
router.post(
  "/upload",
  authenticateToken,
  upload.single("receipt"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      res.json({
        message: "Receipt uploaded successfully",
        filePath: req.file.path,
        filename: req.file.filename,
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload receipt" });
    }
  }
);

module.exports = router;
