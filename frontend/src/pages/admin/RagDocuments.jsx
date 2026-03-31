import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import { Upload, Trash2, FileText, CheckCircle, XCircle, Loader } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RagDocuments() {
  const { user } = useAuthStore();
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchDocs = async () => {
    try {
      const { data } = await api.get(`/admin/${user.id}/rag/documents`);
      setDocuments(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user?.id) fetchDocs(); }, [user]);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Only PDF files are supported');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const { data } = await api.post(`/admin/${user.id}/rag/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(data.message);
      fetchDocs();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (docId) => {
    if (!confirm('Delete this document and all its indexed vectors?')) return;
    try {
      await api.delete(`/admin/${user.id}/rag/documents/${docId}`);
      toast.success('Document deleted');
      fetchDocs();
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const statusBadge = (status) => {
    const styles = {
      ready: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      processing: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      failed: 'bg-red-500/10 text-red-400 border-red-500/20',
    };
    const icons = { ready: CheckCircle, processing: Loader, failed: XCircle };
    const Icon = icons[status] || FileText;
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${styles[status] || ''}`}>
        <Icon className={`w-3 h-3 ${status === 'processing' ? 'animate-spin' : ''}`} />
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">RAG Knowledge Base</h1>
          <p className="text-slate-400">Upload medical PDFs to power the AI Health Assistant.</p>
        </div>

        <label className={`glass-btn-primary flex items-center gap-2 cursor-pointer ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
          <Upload className="w-4 h-4" />
          {uploading ? 'Processing...' : 'Upload PDF'}
          <input type="file" accept=".pdf" onChange={handleUpload} className="hidden" />
        </label>
      </div>

      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-300 animate-pulse">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="p-16 text-center text-slate-500 border-dashed">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>No documents uploaded yet. Upload a health-related PDF to get started.</p>
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 text-slate-300 uppercase tracking-wider text-xs font-semibold">
                <th className="p-5 pl-8">Filename</th>
                <th className="p-5">Status</th>
                <th className="p-5">Chunks</th>
                <th className="p-5">Uploaded</th>
                <th className="p-5 pr-8">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map(doc => (
                <tr key={doc.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="p-5 pl-8 text-white font-medium flex items-center gap-3">
                    <FileText className="w-5 h-5 text-red-400" />
                    {doc.filename}
                  </td>
                  <td className="p-5">{statusBadge(doc.status)}</td>
                  <td className="p-5 text-slate-300 font-bold">{doc.chunk_count}</td>
                  <td className="p-5 text-slate-400 text-sm">{new Date(doc.uploaded_at).toLocaleDateString()}</td>
                  <td className="p-5 pr-8">
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="p-2 rounded-lg hover:bg-red-500/10 text-red-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
