'use client';

import React, { useState } from 'react';
import { FileDown, Check, Loader2 } from 'lucide-react';
import { getExportWordUrl, getExportExcelUrl, downloadExportFile } from '@/lib/api';

export const ExportButtons = ({ queryId }) => {
  const [exportingWord, setExportingWord] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [wordDone, setWordDone] = useState(false);
  const [excelDone, setExcelDone] = useState(false);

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

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      const url = getExportExcelUrl(queryId);
      await downloadExportFile(url, `RAG_Report_${queryId}.xlsx`);
      setExcelDone(true);
      setTimeout(() => setExcelDone(false), 2000);
    } catch (error) {
      console.error('Failed to export Excel document:', error);
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2 mt-3">
      <button
        onClick={handleExportWord}
        disabled={exportingWord || wordDone}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-all disabled:opacity-50"
      >
        {exportingWord ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : wordDone ? (
          <Check className="w-3.5 h-3.5 text-emerald-400" />
        ) : (
          <FileDown className="w-3.5 h-3.5 text-blue-400" />
        )}
        <span>Export to Word</span>
      </button>

      <button
        onClick={handleExportExcel}
        disabled={exportingExcel || excelDone}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-all disabled:opacity-50"
      >
        {exportingExcel ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : excelDone ? (
          <Check className="w-3.5 h-3.5 text-emerald-400" />
        ) : (
          <FileDown className="w-3.5 h-3.5 text-emerald-400" />
        )}
        <span>Export to Excel</span>
      </button>
    </div>
  );
};
