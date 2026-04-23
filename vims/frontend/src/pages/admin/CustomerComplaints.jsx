import React, { useEffect, useState } from 'react';
import { API_BASE, getToken } from '../../api/auth';
import { useNavigate } from 'react-router-dom';

const CustomerComplaints = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchComplaints = async () => {
      setLoading(true);
      try {
        const token = getToken();
        const res = await fetch(`${API_BASE}/api/customers/complaints`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const body = await res.json().catch(() => null);
        if (res.ok) {
          setComplaints(body?.data?.complaints || []);
        } else {
          console.error('Failed to load complaints', res.status, body);
        }
      } catch (err) {
        console.error('Error fetching complaints', err);
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, []);

  return (
    <>
    <div className="min-h-screen py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">My Complaints</h1>
            <button
              className="px-4 py-2 bg-blue-600 text-white rounded-lg"
              onClick={() => navigate('/customer/complaints/new')}
            >
              New Complaint
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          {loading ? (
            <div>Loading complaints...</div>
          ) : complaints.length === 0 ? (
            <div className="text-gray-600">You have not submitted any complaints yet.</div>
          ) : (
            <ul className="space-y-4">
              {complaints.map(c => {
                const replyCount = c.responses?.length || 0;
                const hasNewAdminReply = c.responses?.some(r => (r.user?.role === 'admin' || r.user?.role === 'staff') && !r.readByCustomer);
                const lastResponse = c.responses && c.responses.length ? new Date(c.responses[c.responses.length - 1].timestamp) : null;
                return (
                <li key={c._id} className="p-4 border rounded-lg">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-semibold">{c.title}</div>
                      <div className="flex items-center space-x-3 text-sm text-gray-500">
                        <div>{c.complaintType || c.category}</div>
                        <div>•</div>
                        <div>{replyCount} replies</div>
                        {lastResponse && <div>• {lastResponse.toLocaleString()}</div>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {hasNewAdminReply && (
                        <div className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full text-xs">New reply from admin</div>
                      )}
                      <div className="text-sm text-gray-500">{new Date(c.createdAt).toLocaleString()}</div>
                      <button onClick={() => setSelected(c)} className="text-sm px-3 py-1 bg-blue-600 text-white rounded">View</button>
                    </div>
                  </div>
                </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
    
    {/* Detail Modal */}
    {selected && (
      <div className="fixed inset-0 z-50 bg-black bg-opacity-40 flex items-start justify-center p-6">
        <div className="bg-white rounded-lg w-full max-w-3xl p-6">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-semibold">{selected.title}</h2>
              <div className="text-sm text-gray-500">{selected.complaintType} • {new Date(selected.createdAt).toLocaleString()}</div>
              <div className="text-sm text-gray-400">Status: <strong>{selected.status || selected.status}</strong></div>
            </div>
            <div>
              <button onClick={() => setSelected(null)} className="px-3 py-1 bg-gray-200 rounded">Close</button>
            </div>
          </div>

          <div className="mt-4">
            <h4 className="font-medium">Description</h4>
            <p className="text-gray-700 mt-1 whitespace-pre-wrap">{selected.description}</p>
          </div>

          {selected.attachments && selected.attachments.length > 0 && (
            <div className="mt-4">
              <h4 className="font-medium">Attachments</h4>
              <ul className="mt-2 space-y-2">
                {selected.attachments.map((a, idx) => (
                  <li key={idx} className="text-sm">
                    {a.url ? (
                      <a href={a.url} target="_blank" rel="noreferrer" className="text-blue-600">Attachment {idx + 1}</a>
                    ) : (
                      <span>Attachment {idx + 1}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4">
            <h4 className="font-medium">Responses</h4>
            {selected.responses && selected.responses.length ? (
              <ul className="space-y-3 mt-2">
                {selected.responses.map((r, i) => (
                  <li key={i} className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">{new Date(r.timestamp).toLocaleString()} • {r.internalNote ? 'Internal' : 'Public'}</div>
                    <div className="mt-1 text-sm text-gray-800">{r.message}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-gray-500 mt-2">No responses yet.</div>
            )}
          </div>

        </div>
      </div>
    )}
    </>
  );
};

export default CustomerComplaints;
