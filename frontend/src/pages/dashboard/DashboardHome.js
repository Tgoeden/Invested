import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Users, TrendingUp, Target, Eye, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { toast } from 'sonner';

export default function DashboardHome() {
  const { user, refreshUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [salesStats, customerList] = await Promise.all([
        api.getSalesStats(),
        api.getCustomers()
      ]);
      setStats(salesStats);
      setCustomers(customerList);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSubscriptionBadge = () => {
    const status = user?.subscription_status;
    switch (status) {
      case 'active':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/20 text-green-500 text-sm">
            <CheckCircle className="w-4 h-4" /> Active
          </span>
        );
      case 'grace':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-500 text-sm">
            <Clock className="w-4 h-4" /> Grace Period
          </span>
        );
      case 'suspended':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 text-red-500 text-sm">
            <AlertTriangle className="w-4 h-4" /> Suspended
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-500/20 text-zinc-500 text-sm">
            <Clock className="w-4 h-4" /> Setup Required
          </span>
        );
    }
  };

  const topClients = customers.filter(c => c.is_top_client).slice(0, 6);
  const hotLeads = customers.filter(c => c.temperature === 'hot');
  const warmLeads = customers.filter(c => c.temperature === 'warm');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="text-zinc-500 mt-1">{user?.dealership || 'Your Digital Command Center'}</p>
        </div>
        {getSubscriptionBadge()}
      </div>

      {/* Warning Banner */}
      {user?.subscription_status === 'pending' && (
        <div className="card bg-yellow-500/10 border-yellow-500/20">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-yellow-500">Complete Your Setup</h3>
              <p className="text-sm text-zinc-400 mt-1">
                Pay the $99 setup fee to activate your digital business card. First month is free!
              </p>
              <Button 
                onClick={() => window.location.href = '/dashboard/billing'}
                className="mt-3 bg-yellow-500 hover:bg-yellow-600 text-black"
                size="sm"
              >
                Complete Setup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-500" />
            </div>
            <span className="text-sm text-zinc-500">Total Customers</span>
          </div>
          <p className="stat-value text-3xl">{customers.length}</p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-red-500" />
            </div>
            <span className="text-sm text-zinc-500">Hot Leads</span>
          </div>
          <p className="stat-value text-3xl text-red-500">{hotLeads.length}</p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
              <Target className="w-5 h-5 text-yellow-500" />
            </div>
            <span className="text-sm text-zinc-500">Sales This Year</span>
          </div>
          <p className="stat-value text-3xl">{stats?.totals?.sales || 0}</p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
              <Eye className="w-5 h-5 text-green-500" />
            </div>
            <span className="text-sm text-zinc-500">Close Rate</span>
          </div>
          <p className="stat-value text-3xl text-green-500">{stats?.ratios?.close_ratio || 0}%</p>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top Clients */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold">Top Clients</h2>
            <span className="text-sm text-zinc-500">{topClients.length}/6</span>
          </div>
          {topClients.length > 0 ? (
            <div className="space-y-3">
              {topClients.map((client) => (
                <div 
                  key={client.id}
                  className="flex items-center gap-4 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center font-bold">
                    {client.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{client.name}</p>
                    <p className="text-sm text-zinc-500">Stage {client.journey_stage + 1}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium
                    ${client.temperature === 'hot' ? 'badge-hot' : 
                      client.temperature === 'warm' ? 'badge-warm' : 'badge-cold'}`}>
                    {client.temperature}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-zinc-500 text-center py-8">No top clients yet</p>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card">
          <h2 className="text-xl font-bold mb-6">Sales Performance</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-zinc-500">Opportunities</span>
              <span className="font-bold">{stats?.totals?.opportunities || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-zinc-500">Write-ups</span>
              <span className="font-bold">{stats?.totals?.write_ups || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-zinc-500">Write-up Ratio</span>
              <span className="font-bold text-blue-500">{stats?.ratios?.write_up_ratio || 0}%</span>
            </div>
            <div className="h-px bg-white/10 my-2" />
            <div className="flex justify-between items-center">
              <span className="text-zinc-500">Yearly Goal</span>
              <span className="font-bold">{stats?.yearly_goal || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-zinc-500">Projected</span>
              <span className="font-bold">{stats?.projected_sales || 0}</span>
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-zinc-500">Goal Progress</span>
                <span className="font-bold text-green-500">{stats?.goal_projection || 0}%</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill"
                  style={{ width: `${Math.min(stats?.goal_projection || 0, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Share Card CTA */}
      <div className="card bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold">
              {user?.subscription_status === 'active' || user?.subscription_status === 'grace' 
                ? 'Share Your Digital Card' 
                : 'Preview Your Digital Card'}
            </h3>
            <p className="text-zinc-400 mt-1">
              {user?.subscription_status === 'active' || user?.subscription_status === 'grace'
                ? 'Send your card link to potential customers to start their journey'
                : 'Complete your subscription to share with customers'}
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={() => window.open(`/card/${user?.id}?preview=true`, '_blank')}
              variant="outline"
              className="bg-white/5 border-white/10 hover:bg-white/10"
              data-testid="preview-card-link-btn"
            >
              Preview Card
            </Button>
            {(user?.subscription_status === 'active' || user?.subscription_status === 'grace') ? (
              <Button
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/card/${user?.id}`);
                  toast.success('Card link copied!');
                }}
                className="btn-primary whitespace-nowrap"
                data-testid="copy-card-link-btn"
              >
                Copy Share Link
              </Button>
            ) : (
              <Button
                onClick={() => window.location.href = '/dashboard/billing'}
                className="btn-primary whitespace-nowrap"
                data-testid="subscribe-now-btn"
              >
                Subscribe to Share
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
