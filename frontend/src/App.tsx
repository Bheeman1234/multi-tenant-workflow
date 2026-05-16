import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import api from './api';
import { LogOut, LayoutDashboard, Settings, FileText, ChevronRight, History, Plus } from 'lucide-react';

// --- Components ---

const Navbar = ({ onLogout }: { onLogout: () => void }) => {
  const tenantName = localStorage.getItem('tenantName');
  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center">
      <div className="flex items-center space-x-8">
        <Link to="/" className="text-xl font-bold text-indigo-600">WorkflowEngine</Link>
        <div className="flex space-x-4 text-sm font-medium text-gray-600">
          <Link to="/" className="hover:text-indigo-600">Dashboard</Link>
          <Link to="/workflows" className="hover:text-indigo-600">Workflows</Link>
        </div>
      </div>
      <div className="flex items-center space-x-4">
        <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600 font-semibold uppercase tracking-wider">
          {tenantName || 'No Tenant'}
        </span>
        <button onClick={onLogout} className="text-gray-500 hover:text-red-600 flex items-center space-x-1">
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );
};

const LoginPage = ({ onLogin }: { onLogin: (data: any) => void }) => {
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/login', { email, password });
      onLogin(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full p-8 bg-white rounded-xl shadow-lg">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-8">Sign In</h2>
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-md mb-4 text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input 
              type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2" required 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input 
              type="password" value={password} onChange={e => setPassword(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2" required 
            />
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white p-2 rounded-md font-semibold hover:bg-indigo-700 transition">
            Login
          </button>
        </form>
      </div>
    </div>
  );
};

const TenantSelector = ({ tenants, onSelect }: { tenants: any[], onSelect: (t: any) => void }) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full p-8 bg-white rounded-xl shadow-lg">
        <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">Select Organization</h2>
        <div className="space-y-3">
          {tenants.map(t => (
            <button 
              key={t.id} onClick={() => onSelect(t)}
              className="w-full text-left p-4 border border-gray-200 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition flex justify-between items-center"
            >
              <div>
                <div className="font-bold text-gray-800">{t.name}</div>
                <div className="text-xs text-gray-500 uppercase">{t.role}</div>
              </div>
              <ChevronRight className="text-gray-400" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [items, setItems] = useState<any[]>([]);
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selectedWorkflowId, setSelectedWorkflowId] = useState('');

  const fetchData = async () => {
    const [itemsRes, workflowRes] = await Promise.all([
      api.get('/items'),
      api.get('/workflows')
    ]);
    setItems(itemsRes.data);
    setWorkflows(workflowRes.data);
    if (workflowRes.data.length > 0) setSelectedWorkflowId(workflowRes.data[0].id);
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/items', { 
      title: newTitle, 
      workflowId: selectedWorkflowId,
      data: {} 
    });
    setNewTitle('');
    setShowCreate(false);
    fetchData();
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Work Items</h1>
        <button 
          onClick={() => setShowCreate(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-md flex items-center space-x-2 hover:bg-indigo-700"
        >
          <Plus size={18} />
          <span>New Request</span>
        </button>
      </div>

      {showCreate && (
        <div className="bg-white p-6 rounded-lg shadow-sm mb-8 border border-gray-200">
          <form onSubmit={handleCreate} className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input value={newTitle} onChange={e => setNewTitle(e.target.value)} className="w-full border p-2 rounded" placeholder="Item description..." required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Workflow</label>
              <select value={selectedWorkflowId} onChange={e => setSelectedWorkflowId(e.target.value)} className="border p-2 rounded bg-white">
                {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Create</button>
            <button type="button" onClick={() => setShowCreate(false)} className="bg-gray-100 px-4 py-2 rounded">Cancel</button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Title</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Workflow</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Current State</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Version</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map(item => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-900">{item.title}</td>
                <td className="px-6 py-4 text-gray-600 text-sm">{item.workflow.name}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${item.currentState.isFinal ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                    {item.currentState.name}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-500 text-sm">v{item.version}</td>
                <td className="px-6 py-4 text-right">
                  <Link to={`/item/${item.id}`} className="text-indigo-600 hover:text-indigo-900 text-sm font-semibold">View Details</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const ItemDetails = () => {
  const { id } = useNavigate() as any; // Note: In a real app we'd use useParams()
  const itemId = window.location.pathname.split('/').pop();
  const [item, setItem] = useState<any>(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const fetchItem = async () => {
    try {
      const res = await api.get(`/items/${itemId}`);
      setItem(res.data);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load item');
    }
  };

  useEffect(() => { fetchItem(); }, [itemId]);

  const handleTransition = async (transitionId: string) => {
    try {
      await api.post(`/items/${itemId}/transition`, { transitionId });
      fetchItem();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Transition failed');
    }
  };

  if (!item) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center space-x-2 text-sm text-gray-500 mb-2">
        <Link to="/" className="hover:text-indigo-600">Items</Link>
        <ChevronRight size={14} />
        <span>{item.title}</span>
      </div>

      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{item.title}</h1>
            <p className="text-gray-500 text-sm">Created in <strong>{item.workflow.name}</strong></p>
          </div>
          <div className="text-right">
            <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${item.currentState.isFinal ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
              {item.currentState.name}
            </span>
            <div className="text-xs text-gray-400 mt-2">Optimistic Lock Version: {item.version}</div>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-6">
          <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">Available Actions</h3>
          <div className="flex gap-3">
            {item.currentState.fromTrans.length === 0 ? (
              <span className="text-gray-400 italic text-sm">No transitions available (Final State)</span>
            ) : (
              item.currentState.fromTrans.map((t: any) => (
                <button 
                  key={t.id} onClick={() => handleTransition(t.id)}
                  className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700 transition flex items-center space-x-2"
                >
                  <span>{t.name}</span>
                  <ChevronRight size={16} />
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center space-x-2 bg-gray-50">
          <History size={18} className="text-gray-600" />
          <h3 className="font-bold text-gray-800">Audit Trail</h3>
        </div>
        <div className="p-6 space-y-6">
          {item.auditLogs.map((log: any) => (
            <div key={log.id} className="flex space-x-4">
              <div className="flex flex-col items-center">
                <div className="w-3 h-3 rounded-full bg-indigo-500 mt-1.5"></div>
                <div className="w-0.5 h-full bg-gray-100"></div>
              </div>
              <div className="pb-4">
                <p className="text-sm font-bold text-gray-900">{log.action}</p>
                <p className="text-sm text-gray-600">
                  {log.action === 'STATE_TRANSITION' 
                    ? `Transitioned via "${log.details.transitionName}" from ${log.details.from} to ${log.details.to}`
                    : `Item initialized at ${log.details.initialState}`
                  }
                </p>
                <p className="text-xs text-gray-400 mt-1">By {log.user.email} • {new Date(log.createdAt).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- Main Router ---

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedTenantId = localStorage.getItem('tenantId');
    const savedTenantName = localStorage.getItem('tenantName');
    
    if (savedToken && savedTenantId) {
      setUser({ email: 'Logged In' }); // Placeholder
      setSelectedTenant({ id: savedTenantId, name: savedTenantName });
    }
    setLoading(false);
  }, []);

  const handleLogin = (data: any) => {
    localStorage.setItem('token', data.token);
    setUser(data.user);
    setTenants(data.tenants);
    if (data.tenants.length === 1) {
      selectTenant(data.tenants[0]);
    }
  };

  const selectTenant = (tenant: any) => {
    localStorage.setItem('tenantId', tenant.id);
    localStorage.setItem('tenantName', tenant.name);
    setSelectedTenant(tenant);
  };

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
    setSelectedTenant(null);
    setTenants([]);
  };

  if (loading) return <div>Loading...</div>;

  if (!user) return <LoginPage onLogin={handleLogin} />;
  
  if (!selectedTenant && tenants.length > 0) {
    return <TenantSelector tenants={tenants} onSelect={selectTenant} />;
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <Navbar onLogout={handleLogout} />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/item/:id" element={<ItemDetails />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
