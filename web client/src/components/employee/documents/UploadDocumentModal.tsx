import React, { useState } from 'react';
import { FileText, Upload, Send } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import type { EmployeeDocument } from '@/types';

interface UploadDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (doc: Partial<EmployeeDocument>) => Promise<void>;
}

export const UploadDocumentModal: React.FC<UploadDocumentModalProps> = ({
  isOpen,
  onClose,
  onUpload,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EmployeeDocument['category']>('personal');
  const [description, setDescription] = useState('');
  const [fileName, setFileName] = useState('Document_Aadhaar.pdf');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      setLoading(true);
      await onUpload({
        title: title.trim(),
        category,
        description: description.trim(),
        fileType: 'pdf',
        fileSize: '1.4 MB',
        fileUrl: 'https://example.com/doc.pdf',
        status: 'pending',
      });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Compliance / Identity Document"
      description="Documents submitted will be verified by ASTPL HR compliance operations"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Document Title
          </label>
          <input
            type="text"
            placeholder="e.g. Passport Front & Back, Degree Certificate"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Classification Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium"
          >
            <option value="personal">Identity & KYC (Aadhaar / PAN / Passport)</option>
            <option value="company">Company HR & Agreements</option>
            <option value="academic">Academic & Prior Experience Letters</option>
            <option value="tax_payroll">Tax & Payroll (Form 16 / Investment Proof)</option>
            <option value="medical">Medical & Health Fitness</option>
            <option value="other">Other Official Document</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Description / Remarks (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Self-attested copy for annual HR audit"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
          />
        </div>

        {/* File Chooser Simulation */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Select PDF or Image File
          </label>
          <div className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-xs text-slate-500">
            <FileText className="w-5 h-5 text-indigo-500 shrink-0" />
            <span className="font-mono text-slate-700 dark:text-slate-300 truncate">{fileName}</span>
            <button
              type="button"
              className="ml-auto text-indigo-600 hover:text-indigo-500 font-semibold text-[11px]"
              onClick={() => setFileName(`Doc_Upload_${Date.now()}.pdf`)}
            >
              Browse
            </button>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="ghost" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            icon={<Upload className="w-4 h-4" />}
            disabled={loading}
          >
            {loading ? 'Uploading...' : 'Upload Document'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
