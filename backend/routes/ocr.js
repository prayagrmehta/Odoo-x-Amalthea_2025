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
  };

  // Extract amount (look for currency symbols and numbers)
  const amountRegex =
    /(?:USD|INR|EUR|GBP|\$|₹|€|£)\s*(\d+(?:[.,]\d{2})?)|(\d+(?:[.,]\d{2}))\s*(?:USD|INR|EUR|GBP|\$|₹|€|£)/gi;
  const amountMatch = text.match(amountRegex);
  if (amountMatch && amountMatch.length > 0) {
    // Extract just the number
    const numberMatch = amountMatch[0].match(/\d+(?:[.,]\d{2})?/);
    if (numberMatch) {
      data.amount = parseFloat(numberMatch[0].replace(",", "."));
    }
  }

  // Extract date (various formats)
  const dateRegex =
    /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{4}[-/]\d{1,2}[-/]\d{1,2})|(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/gi;
  const dateMatch = text.match(dateRegex);
  if (dateMatch && dateMatch.length > 0) {
    data.date = dateMatch[0];
  }

  // Extract merchant (usually first line or after "merchant" keyword)
  const lines = text.split("\n").filter((line) => line.trim().length > 0);
  if (lines.length > 0) {
    data.merchant = lines[0].trim();
  }

  // Look for merchant keyword
  const merchantRegex = /merchant[:\s]+([^\n]+)/gi;
  const merchantMatch = text.match(merchantRegex);
  if (merchantMatch && merchantMatch.length > 0) {
    data.merchant = merchantMatch[0].replace(/merchant[:\s]+/gi, "").trim();
  }

  // Description (combine relevant lines)
  const descriptionLines = lines.slice(1, Math.min(4, lines.length));
  data.description = descriptionLines.join(" ").trim();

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
