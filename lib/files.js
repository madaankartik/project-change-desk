// Turns an uploaded File into plain text. Accepts .txt and text-based .pdf only.
export const MAX_UPLOAD_BYTES = 1024 * 1024; // 1 MB

export async function extractText(file) {
  if (!file || typeof file === 'string' || !file.name) throw new Error('Please choose a file to upload');
  if (file.size === 0) throw new Error('The file is empty');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('File is larger than 1 MB');

  const name = file.name.toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());
  let text;

  if (name.endsWith('.txt')) {
    text = buf.toString('utf8');
    if (text.includes('\u0000')) throw new Error('This does not look like a text file');
  } else if (name.endsWith('.pdf')) {
    if (buf.subarray(0, 5).toString() !== '%PDF-') throw new Error('This is not a valid PDF file');
    try {
      const { extractText: pdfText, getDocumentProxy } = await import('unpdf');
      const pdf = await getDocumentProxy(new Uint8Array(buf));
      const out = await pdfText(pdf, { mergePages: true });
      text = Array.isArray(out.text) ? out.text.join('\n') : out.text;
    } catch {
      throw new Error('Could not read this PDF');
    }
  } else {
    throw new Error('Only .txt and text-based .pdf files are allowed');
  }

  text = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!text) throw new Error('No text found in the file (scanned PDFs are not supported)');
  return text;
}
