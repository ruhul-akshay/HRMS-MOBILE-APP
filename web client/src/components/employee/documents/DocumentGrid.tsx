import React, { useState, useMemo } from 'react';
import { FileText, Download, Eye, CheckCircle2, Clock, Trash2, Search, Lock, Unlock, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { SearchInput } from '@/components/common/SearchInput';
import type { EmployeeDocument } from '@/types';

interface DocumentGridProps {
  documents: EmployeeDocument[];
  onDeleteDocument?: (id: string) => void;
  className?: string;
}

export const DocumentGrid: React.FC<DocumentGridProps> = ({
  documents,
  onDeleteDocument,
  className = '',
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [search, setSearch] = useState('');

  const categories = [
    { id: 'all', label: 'All Documents' },
    { id: 'company', label: 'Company HR' },
    { id: 'personal', label: 'Identity & KYC' },
    { id: 'academic', label: 'Academic & Exp' },
    { id: 'tax_payroll', label: 'Tax & Payroll' },
  ];

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      const matchesCat = activeCategory === 'all' || doc.category === activeCategory;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.description?.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [documents, activeCategory, search]);

  const handleDownload = (doc: EmployeeDocument) => {
    window.open(doc.fileUrl, '_blank');
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Category Pills & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCategory(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeCategory === c.id
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-72">
          <SearchInput
            placeholder="Search documents..."
            value={search}
            onChange={setSearch}
          />
        </div>
      </div>

      {/* Grid of Documents */}
      {filteredDocs.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <FileText className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
          <p className="text-xs text-slate-500">No documents found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => {
            const isVerified = doc.status === 'verified';
            const isLocked = isVerified || doc.isLocked === true;
            const isRejected = doc.status === 'rejected';

            return (
              <div
                key={doc.id || doc._id}
                className={`p-5 rounded-3xl border shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                  isVerified
                    ? 'bg-emerald-50/30 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-800/60'
                    : isRejected
                    ? 'bg-rose-50/30 dark:bg-rose-950/20 border-rose-200/70 dark:border-rose-800/60'
                    : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      {isVerified ? (
                        <Lock className="w-5 h-5 text-emerald-600" />
                      ) : isRejected ? (
                        <AlertCircle className="w-5 h-5 text-rose-600" />
                      ) : (
                        <FileText className="w-5 h-5" />
                      )}
                    </div>
                    <Badge
                      variant={isVerified ? 'success' : isRejected ? 'danger' : 'warning'}
                      size="sm"
                      className="flex items-center gap-1 font-mono text-[10px]"
                    >
                      {isLocked && <Lock className="w-2.5 h-2.5" />}
                      {isVerified ? 'VERIFIED & LOCKED' : doc.status?.toUpperCase() || 'PENDING'}
                    </Badge>
                  </div>

                  <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 line-clamp-1 mb-1">
                    {doc.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 line-clamp-2 mb-2">
                    {doc.description || 'Official verified document record'}
                  </p>

                  {isRejected && doc.rejectionReason && (
                    <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 text-[10px] font-semibold mb-2">
                      HR Rejection: {doc.rejectionReason}
                    </div>
                  )}

                  <div className="text-[10px] text-slate-400 font-mono">
                    {doc.fileSize || '1.2 MB'} • {doc.fileType?.toUpperCase() || 'PDF'}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<Download className="w-3.5 h-3.5" />}
                    onClick={() => handleDownload(doc)}
                  >
                    Download
                  </Button>

                  {isLocked ? (
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      Protected Record
                    </span>
                  ) : (
                    onDeleteDocument && doc.category !== 'company' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:text-rose-700"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => onDeleteDocument(doc.id || doc._id!)}
                      >
                        Delete
                      </Button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
