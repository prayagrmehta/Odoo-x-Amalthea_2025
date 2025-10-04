from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
import pytesseract
from PIL import Image
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM, pipeline
import torch
import json
import io
import re
import os

# Load Hugging Face token from environment variable
HF_TOKEN = os.getenv("HF_TOKEN")

app = FastAPI(title="Receipt Parser API")

def extract_text(image_bytes: bytes) -> str:
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    return pytesseract.image_to_string(image)

def parse_with_rules(text: str) -> dict:
    data = {
        "company_name": "Not found",
        "date": "Not found",
        "total_expense": "Not found",
        "category": "Other",
        "description": "Not found",
        "summary": "Not available"
    }

    lines = text.split('\n')

    # Company name
    for line in lines:
        if line.strip() and len(line.strip()) > 2:
            data["company_name"] = line.strip()
            break

    # Date extraction
    date_patterns = [
        r'\d{1,2}[/-]\d{1,2}[/-]\d{2,4}',
        r'\d{4}[/-]\d{1,2}[/-]\d{1,2}',
        r'(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{4}'
    ]
    for pattern in date_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            data["date"] = match.group()
            break

    # Amount extraction
    amount_patterns = [
        r'(?:total|amount due|balance|grand total)[\s:$]*(\d+[,.]?\d*\.?\d*)',
        r'\$\s*(\d+[,.]?\d*\.?\d*)\s*(?:total|due)',
        r'total[\s:]*\$?\s*(\d+[,.]?\d*\.?\d*)'
    ]
    for pattern in amount_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            data["total_expense"] = f"${match.group(1).replace(',', '')}"
            break

    # Description (first few items)
    items = []
    for line in lines:
        if re.search(r'\$?\d+\.\d{2}', line) and len(line.strip()) > 5:
            item = re.sub(r'\$?\d+\.\d{2}.*', '', line).strip()
            if item and len(item) > 2:
                items.append(item)
    if items:
        data["description"] = ", ".join(items[:3]) + ("..." if len(items) > 3 else "")

    # Category detection
    text_lower = text.lower()
    categories = {
        "Food": ["restaurant", "cafe", "food", "pizza", "burger", "coffee", "grocery", "market"],
        "Transportation": ["uber", "lyft", "taxi", "gas", "fuel", "parking", "toll"],
        "Entertainment": ["movie", "cinema", "theater", "game", "concert", "ticket"],
        "Shopping": ["store", "shop", "retail", "mall", "boutique", "furniture"],
        "Healthcare": ["pharmacy", "clinic", "hospital", "medical", "doctor"],
        "Utilities": ["electric", "water", "gas bill", "internet", "phone"],
    }
    for cat, keywords in categories.items():
        if any(k in text_lower for k in keywords):
            data["category"] = cat
            break

    # Summary
    company = data["company_name"]
    amount = data["total_expense"]
    data["summary"] = f"Receipt from {company} for {amount}"

    return data

# Load Hugging Face LLM
model_name = "google/flan-t5-small"
tokenizer = AutoTokenizer.from_pretrained(model_name, token=HF_TOKEN)
model = AutoModelForSeq2SeqLM.from_pretrained(model_name, device_map="auto", token=HF_TOKEN)
generator = pipeline("text2text-generation", model=model, tokenizer=tokenizer)

def parse_with_llm(text: str) -> dict:
    prompt = f"""Analyze this receipt and extract in JSON:
    - date
    - total_expense
    - company_name
    - description
    - category

    Receipt text:
    {text}

    Respond only with valid JSON:
    """

    try:
        output = generator(prompt, max_new_tokens=400, temperature=0.2)[0]['generated_text']
        start, end = output.find("{"), output.rfind("}") + 1
        if start != -1 and end > start:
            parsed = json.loads(output[start:end])
        else:
            parsed = parse_with_rules(text)
    except Exception:
        parsed = parse_with_rules(text)

    try:
        summary_prompt = f"Summarize this receipt in one sentence:\n{text}\nSummary:"
        summary = generator(summary_prompt, max_new_tokens=50, temperature=0.3)[0]['generated_text'].strip()
        parsed['summary'] = summary if summary else parse_with_rules(text)['summary']
    except Exception:
        parsed['summary'] = parse_with_rules(text)['summary']

    return parsed

@app.post("/parse_receipt/")
async def parse_receipt(file: UploadFile = File(...), use_llm: bool = True):
    if not file.filename.lower().endswith((".png", ".jpg", ".jpeg", ".bmp", ".tiff")):
        raise HTTPException(status_code=400, detail="Invalid image file type")

    try:
        image_bytes = await file.read()
        text = extract_text(image_bytes)

        if use_llm:
            data = parse_with_llm(text)
        else:
            data = parse_with_rules(text)

        return JSONResponse(content={
            "receipt_summary": data.get("summary", "N/A"),
            "extracted_data": {
                "company_name": data.get("company_name", "Not found"),
                "date": data.get("date", "Not found"),
                "total_expense": data.get("total_expense", "Not found"),
                "category": data.get("category", "Not found"),
                "description": data.get("description", "Not found")
            }
        })

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
