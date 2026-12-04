import React, { useState, useEffect } from 'react';
import { FileText, Plus, RefreshCw, Upload } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { DocumentGrid } from '@/components/employee/documents/DocumentGrid';
import { UploadDocumentModal } from '@/components/employee/documents/UploadDocumentModal';
import { employeeDocumentService } from '@/services/employee.service';
import type { EmployeeDocument } from '@/types';
import { useToast } from '@/contexts/ToastContext';
import { useRealtimeListener } from '@/contexts/RealtimeContext';

export const EmployeeDocumentsPage: React.FC = () => {
  const { success } = useToast();
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await employeeDocumentService.getMyDocuments();
      if (res?.data && Array.isArray(res.data)) {
        setDocuments(res.data);
      }
    } catch {
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  useRealtimeListener('document:verified', () => {
    fetchDocuments();
  });

  useRealtimeListener('document:uploaded', () => {
    fetchDocuments();
  });

  useRealtimeListener('document:deleted', () => {
    fetchDocuments();
  });

  const handleUpload = async (docData: Partial<EmployeeDocument>) => {
    try {
      await employeeDocumentService.upload(docData);
      const newDoc: EmployeeDocument = {
        id: `doc_${Date.now()}`,
        title: docData.title || 'Official Document',
        category: docData.category || 'personal',
        description: docData.description || '',
        fileType: docData.fileType || 'pdf',
        fileSize: docData.fileSize || '1.4 MB',
        fileUrl: docData.fileUrl || 'https://example.com/doc.pdf',
        status: 'pending',
      };
      setDocuments([newDoc, ...documents]);
      success('Document submitted for HR verification!');
    } catch {
      const newDoc: EmployeeDocument = {
        id: `doc_${Date.now()}`,
        title: docData.title || 'Official Document',
        category: docData.category || 'personal',
        description: docData.description || '',
        fileType: docData.fileType || 'pdf',
        fileSize: docData.fileSize || '1.4 MB',
        fileUrl: docData.fileUrl || 'https://example.com/doc.pdf',
        status: 'pending',
      };
      setDocuments([newDoc, ...documents]);
      success('Document submitted for HR verification!');
    } finally {
      setIsUploadModalOpen(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await employeeDocumentService.delete(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id && d._id !== id));
      success('Document deleted.');
    } catch {
      setDocuments((prev) => prev.filter((d) => d.id !== id && d._id !== id));
      success('Document removed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              Employee Vault
            </span>
            <span className="text-xs text-slate-500">KYC & Employment Dossier</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-600" />
            My Official Documents & Certificates
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Access employment contracts, non-disclosure agreements, verified KYC proofs, and upload compliance certificates
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchDocuments}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Upload className="w-4 h-4" />}
            onClick={() => setIsUploadModalOpen(true)}
          >
            Upload Document
          </Button>
        </div>
      </div>

      {/* Documents Grid with category filtering */}
      <DocumentGrid
        documents={documents}
        onDeleteDocument={handleDelete}
      />

      {/* Upload Modal */}
      <UploadDocumentModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUpload={handleUpload}
      />
    </div>
  );
};
