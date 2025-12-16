import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, FileText, Trash2, Eye, MoreVertical, File, Loader2 } from 'lucide-react';
import { DocumentFile } from '../types';
import { listDocuments, uploadDocument, deleteDocument, ApiDocument } from '../api';

export const DocumentsView: React.FC = () => {
  const [docs, setDocs] = useState<DocumentFile[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadDocs = async () => {
    try {
      setLoading(true);
      const apiDocs: ApiDocument[] = await listDocuments(0, 100);
      const mapped: DocumentFile[] = apiDocs.map((d) => ({
        id: d.id,
        name: d.filename,
        type: d.fileType.toUpperCase() as DocumentFile['type'],
        size: '', // size not exposed in this endpoint for now
        status: d.status as DocumentFile['status'],
        uploadedAt: d.uploadedAt,
        chunks: 0,
      }));
      setDocs(mapped);
    } catch (e) {
      console.error('Failed to load documents', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      await uploadDocument(file);
      await loadDocs();
    } catch (err) {
      console.error('Upload failed', err);
      alert('Upload failed. Check backend logs for details.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDelete = async (docId: string, docName: string) => {
    if (!confirm(`Are you sure you want to delete "${docName}"?\n\nThis will remove the document, all its chunks, and vectors from Pinecone. This action cannot be undone.`)) {
      return;
    }

    try {
      setDeletingId(docId);
      await deleteDocument(docId);
      // Close details modal if the deleted doc was selected
      if (selectedDoc?.id === docId) {
        setSelectedDoc(null);
      }
      // Reload the list
      await loadDocs();
    } catch (err) {
      console.error('Delete failed', err);
      alert(`Failed to delete document: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-6 overflow-y-auto pr-2">
      {/* Upload Card */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-8 border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-industrial-500 dark:hover:border-industrial-400 transition-colors cursor-pointer group">
        <div className="flex flex-col items-center text-center">
          <div className="h-16 w-16 bg-industrial-50 dark:bg-slate-700 rounded-full flex items-center justify-center mb-4 group-hover:bg-industrial-100 dark:group-hover:bg-slate-600 transition-colors">
            <UploadCloud className="h-8 w-8 text-industrial-600 dark:text-industrial-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Click or drag file to this area to upload</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-1 mb-4">Support for a single or bulk upload. Strictly prohibited from uploading company data or other banned files.</p>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.txt,.doc,.docx"
            onChange={handleFileSelect}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-6 py-2 bg-industrial-600 hover:bg-industrial-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg shadow-sm transition-colors"
          >
            {uploading ? 'Uploading…' : 'Browse Files (PDF, TXT, DOCX)'}
          </button>
          <p className="text-xs text-slate-400 mt-4">Max file size: 50MB</p>
        </div>
      </div>

      {/* Documents Table */}
      <div className="bg-white dark:bg-slate-900 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
            <h3 className="font-semibold text-slate-800 dark:text-white">Ingested Documents</h3>
            <span className="text-sm text-slate-500">
              {loading ? 'Loading…' : `${docs.length} files total`}
            </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase font-medium text-xs">
              <tr>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Size</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Uploaded</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {docs.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-200 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-400" />
                    {doc.name}
                  </td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{doc.type}</td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{doc.size}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                      ${doc.status === 'processed' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 
                        doc.status === 'processing' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' : 
                        'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'}`}>
                      {doc.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{doc.uploadedAt}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                        <button 
                            onClick={() => setSelectedDoc(doc)}
                            className="p-1.5 text-slate-400 hover:text-industrial-600 hover:bg-industrial-50 dark:hover:bg-slate-700 rounded transition-colors"
                            title="View details"
                        >
                            <Eye className="h-4 w-4" />
                        </button>
                        <button 
                            onClick={() => handleDelete(doc.id, doc.name)}
                            disabled={deletingId === doc.id}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-700 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Delete document"
                        >
                            {deletingId === doc.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Trash2 className="h-4 w-4" />
                            )}
                        </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details Modal/Drawer (Simplified as absolute overlay for demo) */}
      {selectedDoc && (
        <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
            <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-right duration-200">
                <div className="flex justify-between items-start mb-6">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">Document Details</h2>
                    <button onClick={() => setSelectedDoc(null)} className="text-slate-400 hover:text-slate-600">Close</button>
                </div>
                
                <div className="space-y-6">
                    <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="h-10 w-10 bg-industrial-100 dark:bg-slate-700 rounded-lg flex items-center justify-center text-industrial-600">
                                <File className="h-6 w-6" />
                            </div>
                            <div>
                                <div className="font-semibold text-slate-900 dark:text-white">{selectedDoc.name}</div>
                                <div className="text-sm text-slate-500">{selectedDoc.size} • {selectedDoc.type}</div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <span className="block text-slate-500">Status</span>
                                <span className="font-medium text-green-600">{selectedDoc.status}</span>
                            </div>
                            <div>
                                <span className="block text-slate-500">Chunks</span>
                                <span className="font-medium dark:text-slate-200">{selectedDoc.chunks} vectors</span>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h4 className="font-semibold text-slate-800 dark:text-white mb-3">Vector Indices Preview</h4>
                        <div className="space-y-2">
                             {[1, 2, 3].map((i) => (
                                <div key={i} className="p-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:border-industrial-300">
                                    <div className="font-mono text-slate-400 mb-1">ID: vec_{selectedDoc.id}_{i}</div>
                                    <p className="text-slate-600 dark:text-slate-300 line-clamp-2">
                                        "Ensure the safety valve is checked every 4 hours... failure to do so may result in pressure buildup..."
                                    </p>
                                </div>
                             ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};
