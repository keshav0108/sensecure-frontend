const fs = require('fs');
const path = require('path');

// Read the environment variable
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sensecure.ai/api';
// const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3001';
// Path to the PDF viewer HTML file
const pdfViewerPath = path.join(__dirname, '../public/documents/pdf-viewer.html');

// Read the file
let content = fs.readFileSync(pdfViewerPath, 'utf8');

// Replace the placeholder with the actual value
content = content.replace('__NEXT_PUBLIC_BASE_URL__', baseUrl);

// Write the file back
fs.writeFileSync(pdfViewerPath, content, 'utf8');

console.log('Successfully replaced environment variables in PDF viewer HTML.'); 