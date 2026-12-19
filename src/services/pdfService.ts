import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
  isScannedLikely: boolean;
}

export async function extractPdfText(file: File): Promise<PdfExtractionResult> {
  if (file.type !== 'application/pdf') {
    throw new Error('Only PDF files are supported.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('PDF exceeds 10 MB free-tier limit. Please attach it as a Google Drive / LMS link instead.');
  }

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const maxPages = Math.min(pdf.numPages, 80);

  let fullText = '';
  for (let i = 1; i <= maxPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item: any) => ('str' in item ? item.str : ''))
      .join(' ');
    fullText += `\n[Page ${i}] ${pageText}`;
    if (fullText.length >= 100000) {
      fullText = fullText.slice(0, 100000);
      break;
    }
  }

  const trimmed = fullText.trim();
  return {
    text: trimmed,
    pageCount: pdf.numPages,
    isScannedLikely: trimmed.length < 100,
  };
}
