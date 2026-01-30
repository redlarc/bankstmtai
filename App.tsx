import React, { useState, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { Transaction, AppStatus } from './types';
import { convertPdfToImages } from './services/pdfService';
import { extractTransactionsFromImages } from './services/geminiService';
import TransactionTable from './components/TransactionTable';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setErrorMsg('Please upload a valid PDF file.');
      return;
    }

    try {
      setStatus(AppStatus.CONVERTING_PDF);
      setErrorMsg(null);
      
      // Step 1: Convert PDF to Images
      const images = await convertPdfToImages(file);
      
      if (images.length === 0) {
        throw new Error("Could not extract any pages from the PDF.");
      }

      setStatus(AppStatus.EXTRACTING_DATA);

      // Step 2: Send to Gemini
      // We process all pages at once (if small enough) or could chunk them. 
      // For simplicity and context, we try all at once, but limit to first 10 pages for safety in this demo
      const pagesToProcess = images.slice(0, 10);
      const extractedData = await extractTransactionsFromImages(pagesToProcess);
      
      setTransactions(extractedData);
      setStatus(AppStatus.REVIEW);

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'An unexpected error occurred.');
      setStatus(AppStatus.ERROR);
    }
  };

  const handleExport = () => {
    // Format data for Excel
    const exportData = transactions.map(t => ({
      Date: t.date,
      Description: t.description,
      Amount: t.amount,
      Type: t.amount >= 0 ? 'Credit' : 'Debit'
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Bank Statement");
    
    // Auto-width columns
    const max_width = exportData.reduce((w, r) => Math.max(w, r.Description.length), 10);
    worksheet["!cols"] = [ { wch: 12 }, { wch: Math.min(50, max_width) }, { wch: 10 }, { wch: 8 } ];

    XLSX.writeFile(workbook, "bank_statement_export.xlsx");
  };

  const handleReset = () => {
    setStatus(AppStatus.IDLE);
    setTransactions([]);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 text-slate-900">
      
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-1.5 rounded-lg shadow-sm">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 3.666V14m-7 8a2 2 0 01-2-2V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V19a2 2 0 01-2 2h-1" />
              </svg>
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-blue-500">
              BankStmtAI
            </h1>
          </div>
          {status === AppStatus.REVIEW && (
             <div className="flex gap-3">
               <button 
                onClick={handleReset}
                className="text-sm text-gray-500 hover:text-gray-800 font-medium px-4 py-2"
               >
                 Start Over
               </button>
               <button 
                onClick={handleExport}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-md transition-all hover:shadow-lg active:scale-95"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                 </svg>
                 Export Excel
               </button>
             </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* State: IDLE - Upload Area */}
        {status === AppStatus.IDLE && (
          <div className="max-w-xl mx-auto text-center mt-10">
            <h2 className="text-3xl font-extrabold text-slate-800 mb-4">
              Turn PDF Statements into Excel
            </h2>
            <p className="text-slate-500 mb-8 text-lg">
              Upload your bank statement PDF. We use AI to visually read the document and extract exact transaction data.
            </p>

            <label className="group relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-blue-200 rounded-2xl bg-white cursor-pointer hover:bg-blue-50/30 hover:border-blue-400 transition-all shadow-sm hover:shadow-md">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <div className="p-4 bg-blue-100 text-blue-600 rounded-full mb-4 group-hover:scale-110 transition-transform duration-200">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <p className="mb-2 text-lg font-medium text-gray-700">Click to upload PDF</p>
                <p className="text-sm text-gray-400">or drag and drop file here</p>
              </div>
              <input 
                type="file" 
                className="hidden" 
                accept="application/pdf"
                onChange={handleFileUpload}
              />
            </label>
            
            <div className="mt-8 flex justify-center gap-6 text-sm text-gray-400">
              <div className="flex items-center gap-1">
                <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                Secure Processing
              </div>
              <div className="flex items-center gap-1">
                 <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                High Accuracy OCR
              </div>
            </div>
          </div>
        )}

        {/* State: LOADING */}
        {(status === AppStatus.CONVERTING_PDF || status === AppStatus.EXTRACTING_DATA) && (
          <div className="max-w-md mx-auto mt-20 text-center">
            <div className="relative w-24 h-24 mx-auto mb-8">
              <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              {status === AppStatus.CONVERTING_PDF ? 'Reading PDF...' : 'Analyzing Transactions...'}
            </h3>
            <p className="text-gray-500">
              {status === AppStatus.CONVERTING_PDF 
                ? 'Converting pages to high-res images.' 
                : 'Gemini AI is extracting date, description and amounts.'}
            </p>
          </div>
        )}

        {/* State: ERROR */}
        {status === AppStatus.ERROR && (
          <div className="max-w-md mx-auto mt-20 text-center bg-white p-8 rounded-2xl shadow-lg border border-red-100">
            <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Extraction Failed</h3>
            <p className="text-gray-500 mb-6">{errorMsg}</p>
            <button 
              onClick={handleReset}
              className="bg-gray-900 text-white px-6 py-2 rounded-lg hover:bg-black transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {/* State: REVIEW */}
        {status === AppStatus.REVIEW && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex items-start gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <div>
                <h4 className="text-sm font-semibold text-blue-900">Review Data</h4>
                <p className="text-sm text-blue-700 mt-1">
                  Verify the extracted transactions below. You can edit any field before exporting to Excel.
                </p>
              </div>
            </div>
            
            <TransactionTable 
              transactions={transactions} 
              onUpdate={setTransactions} 
            />
          </div>
        )}

      </main>
    </div>
  );
};

export default App;
