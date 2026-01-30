import * as pdfjsLib from 'https://esm.sh/pdfjs-dist@3.11.174';

/**
 * PDF.js often has issues with ESM workers from certain CDNs. 
 * Using unpkg.com as the worker source is generally more reliable for cross-origin worker scripts.
 */
const pdfjs = (pdfjsLib as any).default || pdfjsLib;

// Use unpkg for the worker as it provides the raw file without esm.sh's transformations
pdfjs.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

export const convertPdfToImages = async (file: File): Promise<string[]> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    
    // Create the loading task
    const loadingTask = pdfjs.getDocument({
      data: arrayBuffer,
      // Disable worker if it fails to load via network, allowing a fallback to main-thread processing
      disableWorker: false,
      useSystemFonts: true,
    });
    
    const pdf = await loadingTask.promise;
    const numPages = pdf.numPages;
    const images: string[] = [];
    const scale = 2.0; // Optimized scale for Gemini OCR precision

    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale });
      
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      if (!context) throw new Error('Could not create 2D canvas context');

      canvas.height = viewport.height;
      canvas.width = viewport.width;

      const renderContext = {
        canvasContext: context,
        viewport: viewport,
      };

      await page.render(renderContext).promise;
      
      // Use high quality JPEG to preserve text detail for the AI
      const base64 = canvas.toDataURL('image/jpeg', 0.9);
      
      // Extract the raw base64 data (Gemini expects data only, no prefix)
      const base64Data = base64.split(',')[1];
      if (base64Data) {
        images.push(base64Data);
      }
      
      // Clean up memory
      canvas.width = 0;
      canvas.height = 0;
    }

    return images;
  } catch (error: any) {
    console.error('Detailed PDF processing error:', error);
    
    if (error.message?.includes('Worker')) {
      throw new Error('PDF Worker failed to initialize. This is usually a network or CORS issue with the PDF library. Please try refreshing or using a different browser.');
    }
    
    throw new Error('Failed to process PDF file. Please ensure it is a valid, unencrypted PDF.');
  }
};