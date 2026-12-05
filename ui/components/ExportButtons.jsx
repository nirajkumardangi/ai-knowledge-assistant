'use client';

import React, { useState } from 'react';
import { FileDown, Check, Loader2 } from 'lucide-react';
import { getExportWordUrl, getExportPdfUrl, downloadExportFile } from '@/lib/api';

export const ExportButtons = ({ queryId }) => {
  const [exportingWord, setExportingWord] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [wordDone, setWordDone] = useState(false);
  const [pdfDone, setPdfDone] = useState(false);

  const handleExportWord = async () => {
    setExportingWord(true);
    try {
      const url = getExportWordUrl(queryId);
      await downloadExportFile(url, `RAG_Report_${queryId}.docx`);
      setWordDone(true);
      setTimeout(() => setWordDone(false), 2000);
    } catch (error) {
      console.error('Failed to export Word document:', error);
    } finally {
      setExportingWord(false);
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const url = getExportPdfUrl(queryId);
      await downloadExportFile(url, `RAG_Report_${queryId}.pdf`);
      setPdfDone(true);
      setTimeout(() => setPdfDone(false), 2000);
    } catch (error) {
      console.error('Failed to export PDF document:', error);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        onClick={handleExportWord}
        disabled={exportingWord || wordDone}
        className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-white/10 bg-[#2f2f2f]/80 text-[#b4b4b4] hover:text-[#ececec] hover:bg-[#3a3a3a] transition-all disabled:opacity-50"
      >
        {exportingWord ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : wordDone ? (
          <Check className="w-3.5 h-3.5 text-emerald-400" />
        ) : (
          <FileDown className="w-3.5 h-3.5 text-blue-400" />
        )}
        <span>Word</span>
      </button>

      <button
        onClick={handleExportPdf}
        disabled={exportingPdf || pdfDone}
        className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-white/10 bg-[#2f2f2f]/80 text-[#b4b4b4] hover:text-[#ececec] hover:bg-[#3a3a3a] transition-all disabled:opacity-50"
      >
        {exportingPdf ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : pdfDone ? (
          <Check className="w-3.5 h-3.5 text-emerald-400" />
        ) : (
          <FileDown className="w-3.5 h-3.5 text-emerald-400" />
        )}
        <span>PDF</span>
      </button>
    </div>
  );
};
