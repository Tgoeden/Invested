import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Shield, Users, CheckCircle, Clock, AlertTriangle, LogOut } from 'lucide-react';
import { Button } from '../components/ui/button';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function AdminDashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [salespersons, setSalespersons] = useState([]);
  const [loading, setLoading] = useState(true);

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
    pending: salespersons.filter(s => !s.subscription_status || s.subscription_status === 'pending').length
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

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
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
                    <th className="text-left py-3 px-4 text-sm text-zinc-500 font-medium">Created</th>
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
                        <p className="text-zinc-500 text-sm">
                          {new Date(sp.created_at).toLocaleDateString()}
                        </p>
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
            <strong className="text-blue-400">Note:</strong> As Master Admin, you can only view salesperson names, 
            emails, and subscription status. Sales data, customer information, and card designs are private to each salesperson.
          </p>
        </div>
      </div>
    </div>
  );
}
