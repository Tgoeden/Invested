import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Shield, Users, CheckCircle, Clock, AlertTriangle, LogOut, Plus, Trash2, Eye, Copy } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function AdminDashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [salespersons, setSalespersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [newDemo, setNewDemo] = useState({
    name: '',
    email: '',
    phone: '',
    dealership: '',
    title: 'Sales Professional'
  });
  const [createdAccount, setCreatedAccount] = useState(null);

  useEffect(() => {
    loadSalespersons();
  }, []);

  const loadSalespersons = async () => {
    try {
      const data = await api.getAllSalespersons();
      setSalespersons(data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin');
    toast.success('Logged out');
  };

  const handleCreateDemo = async (e) => {
    e.preventDefault();
    if (!newDemo.name || !newDemo.email || !newDemo.phone) {
      toast.error('Please fill in required fields');
      return;
    }

    setCreateLoading(true);
    try {
      const result = await api.createDemoAccount(newDemo);
      setCreatedAccount(result);
      toast.success('Demo account created!');
      loadSalespersons();
      setNewDemo({ name: '', email: '', phone: '', dealership: '', title: 'Sales Professional' });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create account');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteSalesperson = async (sp) => {
    const confirmMsg = sp.is_demo 
      ? `Delete demo account "${sp.name}"? This will remove all their data.`
      : `Delete "${sp.name}" and all their data? This cannot be undone.`;
    
    if (!window.confirm(confirmMsg)) return;

    try {
      await api.deleteSalesperson(sp.id);
      toast.success('Account deleted');
      setSalespersons(salespersons.filter(s => s.id !== sp.id));
    } catch (error) {
      toast.error('Failed to delete account');
    }
  };

  const handlePreviewCard = (salespersonId) => {
    window.open(`/card/${salespersonId}?preview=true`, '_blank');
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return (
          <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-green-500/20 text-green-500 text-xs">
            <CheckCircle className="w-3 h-3" /> Active
          </span>
        );
      case 'grace':
        return (
          <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-yellow-500/20 text-yellow-500 text-xs">
            <Clock className="w-3 h-3" /> Grace
          </span>
        );
      case 'suspended':
        return (
          <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-red-500/20 text-red-500 text-xs">
            <AlertTriangle className="w-3 h-3" /> Suspended
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-500/20 text-zinc-500 text-xs">
            <Clock className="w-3 h-3" /> Pending
          </span>
        );
    }
  };

  const stats = {
    total: salespersons.length,
    active: salespersons.filter(s => s.subscription_status === 'active').length,
    grace: salespersons.filter(s => s.subscription_status === 'grace').length,
    suspended: salespersons.filter(s => s.subscription_status === 'suspended').length,
    pending: salespersons.filter(s => !s.subscription_status || s.subscription_status === 'pending').length,
    demo: salespersons.filter(s => s.is_demo).length
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#050505' }}>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#050505' }}>
      <div className="max-w-6xl mx-auto p-4 lg:p-8 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">InVested Partners</h1>
              <p className="text-sm text-zinc-500">Master Admin Dashboard</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary"
              data-testid="create-demo-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Demo Account
            </Button>
            <Button
              onClick={handleLogout}
              variant="ghost"
              className="text-zinc-500 hover:text-white"
              data-testid="admin-logout-btn"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="card">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-blue-500" />
              <span className="text-sm text-zinc-500">Total</span>
            </div>
            <p className="text-3xl font-bold">{stats.total}</p>
          </div>
          <div className="card">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span className="text-sm text-zinc-500">Active</span>
            </div>
            <p className="text-3xl font-bold text-green-500">{stats.active}</p>
          </div>
          <div className="card">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-yellow-500" />
              <span className="text-sm text-zinc-500">Grace</span>
            </div>
            <p className="text-3xl font-bold text-yellow-500">{stats.grace}</p>
          </div>
          <div className="card">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <span className="text-sm text-zinc-500">Suspended</span>
            </div>
            <p className="text-3xl font-bold text-red-500">{stats.suspended}</p>
          </div>
          <div className="card">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-zinc-500" />
              <span className="text-sm text-zinc-500">Pending</span>
            </div>
            <p className="text-3xl font-bold text-zinc-500">{stats.pending}</p>
          </div>
          <div className="card border-purple-500/30">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-purple-500" />
              <span className="text-sm text-zinc-500">Demo</span>
            </div>
            <p className="text-3xl font-bold text-purple-500">{stats.demo}</p>
          </div>
        </div>

        {/* Salesperson List */}
        <div className="card">
          <h2 className="text-xl font-bold mb-6">All Salespersons</h2>
          {salespersons.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left py-3 px-4 text-sm text-zinc-500 font-medium">Name</th>
                    <th className="text-left py-3 px-4 text-sm text-zinc-500 font-medium">Email</th>
                    <th className="text-left py-3 px-4 text-sm text-zinc-500 font-medium">Status</th>
                    <th className="text-left py-3 px-4 text-sm text-zinc-500 font-medium">Type</th>
                    <th className="text-left py-3 px-4 text-sm text-zinc-500 font-medium">Created</th>
                    <th className="text-right py-3 px-4 text-sm text-zinc-500 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {salespersons.map((sp) => (
                    <tr key={sp.id} className="border-b border-white/5 hover:bg-white/5">
                      <td className="py-4 px-4">
                        <p className="font-semibold">{sp.name}</p>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-zinc-400">{sp.email}</p>
                      </td>
                      <td className="py-4 px-4">
                        {getStatusBadge(sp.subscription_status)}
                      </td>
                      <td className="py-4 px-4">
                        {sp.is_demo ? (
                          <span className="px-2 py-1 rounded-full bg-purple-500/20 text-purple-500 text-xs">
                            Demo
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-full bg-blue-500/20 text-blue-500 text-xs">
                            User
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-zinc-500 text-sm">
                          {new Date(sp.created_at).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            onClick={() => handlePreviewCard(sp.id)}
                            variant="ghost"
                            size="sm"
                            className="text-zinc-400 hover:text-white"
                            title="Preview card"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            onClick={() => copyToClipboard(`${window.location.origin}/card/${sp.id}`)}
                            variant="ghost"
                            size="sm"
                            className="text-zinc-400 hover:text-white"
                            title="Copy card link"
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Button
                            onClick={() => handleDeleteSalesperson(sp)}
                            variant="ghost"
                            size="sm"
                            className="text-red-400 hover:text-red-500 hover:bg-red-500/10"
                            title="Delete account"
                            data-testid={`delete-user-${sp.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center text-zinc-500 py-8">No salespersons registered yet</p>
          )}
        </div>

        {/* Info Note */}
        <div className="card bg-blue-500/10 border-blue-500/20">
          <p className="text-sm text-zinc-400">
            <strong className="text-blue-400">Note:</strong> As Master Admin, you can view subscription status, 
            create demo accounts for demonstrations, and remove test users. Sales data, customer information, 
            and card designs remain private to each salesperson.
          </p>
        </div>
      </div>

      {/* Create Demo Account Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="glass max-w-md">
          <DialogHeader>
            <DialogTitle>Create Demo Account</DialogTitle>
          </DialogHeader>
          
          {createdAccount ? (
            <div className="space-y-4 mt-4">
              <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/30">
                <p className="text-green-500 font-semibold mb-2">Account Created Successfully!</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Email:</span>
                    <span className="font-mono">{createdAccount.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Password:</span>
                    <span className="font-mono">{createdAccount.password}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Card URL:</span>
                    <button 
                      onClick={() => copyToClipboard(`${window.location.origin}/card/${createdAccount.salesperson_id}`)}
                      className="text-blue-500 hover:underline"
                    >
                      Copy Link
                    </button>
                  </div>
                </div>
              </div>
              <Button
                onClick={() => {
                  setCreatedAccount(null);
                  setShowCreateModal(false);
                }}
                className="w-full"
              >
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={handleCreateDemo} className="space-y-4 mt-4">
              <div>
                <Label className="label-base">Name *</Label>
                <Input
                  value={newDemo.name}
                  onChange={(e) => setNewDemo({...newDemo, name: e.target.value})}
                  placeholder="John Smith"
                  className="input-base"
                  required
                  data-testid="demo-name-input"
                />
              </div>
              <div>
                <Label className="label-base">Email *</Label>
                <Input
                  type="email"
                  value={newDemo.email}
                  onChange={(e) => setNewDemo({...newDemo, email: e.target.value})}
                  placeholder="demo@example.com"
                  className="input-base"
                  required
                  data-testid="demo-email-input"
                />
              </div>
              <div>
                <Label className="label-base">Phone *</Label>
                <Input
                  value={newDemo.phone}
                  onChange={(e) => setNewDemo({...newDemo, phone: e.target.value})}
                  placeholder="(555) 123-4567"
                  className="input-base"
                  required
                  data-testid="demo-phone-input"
                />
              </div>
              <div>
                <Label className="label-base">Dealership</Label>
                <Input
                  value={newDemo.dealership}
                  onChange={(e) => setNewDemo({...newDemo, dealership: e.target.value})}
                  placeholder="Premium Auto Group"
                  className="input-base"
                  data-testid="demo-dealership-input"
                />
              </div>
              <div>
                <Label className="label-base">Title</Label>
                <Input
                  value={newDemo.title}
                  onChange={(e) => setNewDemo({...newDemo, title: e.target.value})}
                  placeholder="Sales Professional"
                  className="input-base"
                />
              </div>
              <p className="text-xs text-zinc-500">
                Demo accounts are fully active with a 1-year subscription. Default password is "demo123".
              </p>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 bg-white/5 border-white/10"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 btn-primary"
                  data-testid="create-demo-submit-btn"
                >
                  {createLoading ? <div className="spinner" /> : 'Create Account'}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
