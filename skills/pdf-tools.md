# PDF Tools Skill

PDF generation, reading, and editing for INSA CRM agents.

## MCP Server: pdf-tools

Located at: `/home/wil/insa-crm/mcp-servers/pdf-tools/`

## Available Tools

### Reading
- `pdf_read` - Extract text, metadata, TOC from PDF
- `pdf_search` - Search for text within PDF
- `pdf_to_images` - Convert PDF pages to images

### Editing
- `pdf_edit` - Add text, highlight, redact, watermark, rotate, delete pages
- `pdf_merge` - Combine multiple PDFs
- `pdf_split` - Split PDF by page ranges
- `pdf_compress` - Reduce PDF file size

### CRM Document Generation
- `pdf_create_proposal` - Generate business proposal
- `pdf_create_invoice` - Generate invoice with line items
- `pdf_create_report` - Generate custom report

## Quick Usage Examples

### Read a PDF
```
Use pdf_read with filepath="/path/to/document.pdf"
```

### Create a Proposal
```
Use pdf_create_proposal with:
- company_name: "Client Company"
- client_name: "Contact Name"
- description: "Project description"
- items: [{"description": "Service", "quantity": 1, "unit_price": 1000}]
```

### Create an Invoice
```
Use pdf_create_invoice with:
- invoice_number: "INV-001"
- client_company: "Company Name"
- client_tax_id: "B12345678"
- items: [{"concept": "Service", "quantity": 1, "price": 1000}]
```

### Edit a PDF
```
Use pdf_edit with:
- filepath: "/path/to/document.pdf"
- operations: [
    {"type": "add_watermark", "text": "CONFIDENTIAL"},
    {"type": "highlight", "page": 0, "query": "important text"}
  ]
```

## CLI Usage

```bash
cd /home/wil/insa-crm/mcp-servers/pdf-tools
source venv/bin/activate

# Read info
./cli.py info document.pdf

# Extract text
./cli.py read document.pdf --text

# Create proposal
./cli.py create proposal --company "Acme Corp" --client "John Doe"

# Merge PDFs
./cli.py merge doc1.pdf doc2.pdf -o merged.pdf
```

## Output Directory

Generated PDFs are saved to: `/tmp/crm_docs/`

## Optional: Stirling-PDF

For OCR and advanced features, start Stirling-PDF:

```bash
cd /home/wil/insa-crm/mcp-servers/pdf-tools
docker-compose up -d
```

Access at: http://localhost:8180
