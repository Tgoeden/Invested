import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Target, TrendingUp, Calendar, Plus, Save } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Switch } from '../../components/ui/switch';
import { toast } from 'sonner';

export default function SalesTracker() {
  const [stats, setStats] = useState(null);
  const [goals, setGoals] = useState({ yearly_goal: 120, monthly_tracking_only: false, days_off: [] });
  const [todayActivity, setTodayActivity] = useState({
    date: new Date().toISOString().split('T')[0],
    lot_ups: 0,
    phone_ups: 0,
    internet_leads: 0,
    referrals: 0,
    repeat_customers: 0,
    be_backs: 0,
    opportunities: 0,
    write_ups: 0,
    sales: 0
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, goalsData, activities] = await Promise.all([
        api.getSalesStats(),
        api.getSalesGoals(),
        api.getActivities()
      ]);
      setStats(statsData);
      setGoals(goalsData);
      
      // Find today's activity if exists
      const today = new Date().toISOString().split('T')[0];
      const todayData = activities.find(a => a.date === today);
      if (todayData) {
        setTodayActivity(todayData);
      }
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGoals = async () => {
    setSaving(true);
    try {
      await api.updateSalesGoals(goals);
      toast.success('Goals saved!');
    } catch (error) {
      toast.error('Failed to save goals');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveActivity = async () => {
    setSaving(true);
    try {
      await api.logActivity(todayActivity);
      // Refresh stats
      const newStats = await api.getSalesStats();
      setStats(newStats);
      toast.success('Activity saved!');
    } catch (error) {
      toast.error('Failed to save activity');
    } finally {
      setSaving(false);
    }
  };

  const updateActivity = (field, value) => {
    setTodayActivity(prev => ({
      ...prev,
      [field]: Math.max(0, parseInt(value) || 0)
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Sales Tracker</h1>
        <p className="text-zinc-500 mt-1">Track your performance and hit your goals</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-5 h-5 text-blue-500" />
            <span className="text-sm text-zinc-500">Yearly Goal</span>
          </div>
          <p className="stat-value text-3xl">{goals.yearly_goal}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-green-500" />
            <span className="text-sm text-zinc-500">Total Sales</span>
          </div>
          <p className="stat-value text-3xl text-green-500">{stats?.totals?.sales || 0}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm text-zinc-500">Projected</span>
          </div>
          <p className="stat-value text-3xl">{stats?.projected_sales || 0}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm text-zinc-500">Goal Progress</span>
          </div>
          <p className={`stat-value text-3xl ${(stats?.goal_projection || 0) >= 100 ? 'text-green-500' : (stats?.goal_projection || 0) >= 75 ? 'text-yellow-500' : 'text-red-500'}`}>
            {stats?.goal_projection || 0}%
          </p>
        </div>
      </div>

      {/* Goal Progress Bar */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Goal Progress</h2>
          <span className="text-sm text-zinc-500">{stats?.totals?.sales || 0} / {goals.yearly_goal}</span>
        </div>
        <div className="h-4 bg-zinc-800 rounded-full overflow-hidden">
          <div 
            className="h-full rounded-full transition-all duration-500"
            style={{ 
              width: `${Math.min(((stats?.totals?.sales || 0) / goals.yearly_goal) * 100, 100)}%`,
              background: (stats?.goal_projection || 0) >= 100 
                ? 'linear-gradient(90deg, #10b981, #34d399)' 
                : 'linear-gradient(90deg, #3b82f6, #60a5fa)'
            }}
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Today's Activity */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-blue-500" />
              <h2 className="text-xl font-bold">Today's Activity</h2>
            </div>
            <span className="text-sm text-zinc-500">{todayActivity.date}</span>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            {[
              { key: 'lot_ups', label: 'Lot Ups' },
              { key: 'phone_ups', label: 'Phone Ups' },
              { key: 'internet_leads', label: 'Internet Leads' },
              { key: 'referrals', label: 'Referrals' },
              { key: 'repeat_customers', label: 'Repeat' },
              { key: 'be_backs', label: 'Be-backs' },
            ].map(({ key, label }) => (
              <div key={key}>
                <Label className="text-xs text-zinc-500">{label}</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0 bg-white/5 border-white/10"
                    onClick={() => updateActivity(key, (todayActivity[key] || 0) - 1)}
                  >
                    -
                  </Button>
                  <Input
                    type="number"
                    value={todayActivity[key] || 0}
                    onChange={(e) => updateActivity(key, e.target.value)}
                    className="input-base h-8 text-center w-16"
                    data-testid={`activity-${key}-input`}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0 bg-white/5 border-white/10"
                    onClick={() => updateActivity(key, (todayActivity[key] || 0) + 1)}
                  >
                    +
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-white/5 pt-6">
            <h3 className="font-semibold mb-4">Funnel Metrics</h3>
            <div className="grid grid-cols-3 gap-4">
              {[
                { key: 'opportunities', label: 'Opportunities' },
                { key: 'write_ups', label: 'Write-ups' },
                { key: 'sales', label: 'Sales' },
              ].map(({ key, label }) => (
                <div key={key}>
                  <Label className="text-xs text-zinc-500">{label}</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 w-8 p-0 bg-white/5 border-white/10"
                      onClick={() => updateActivity(key, (todayActivity[key] || 0) - 1)}
                    >
                      -
                    </Button>
                    <Input
                      type="number"
                      value={todayActivity[key] || 0}
                      onChange={(e) => updateActivity(key, e.target.value)}
                      className="input-base h-8 text-center w-16"
                      data-testid={`activity-${key}-input`}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 w-8 p-0 bg-white/5 border-white/10"
                      onClick={() => updateActivity(key, (todayActivity[key] || 0) + 1)}
                    >
                      +
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Button
            onClick={handleSaveActivity}
            disabled={saving}
            className="btn-primary w-full mt-6"
            data-testid="save-activity-btn"
          >
            {saving ? <div className="spinner" /> : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Today's Activity
              </>
            )}
          </Button>
        </div>

        {/* Goals & Ratios */}
        <div className="space-y-6">
          {/* Goals */}
          <div className="card">
            <h2 className="text-xl font-bold mb-6">Goals</h2>
            <div className="space-y-4">
              <div>
                <Label className="label-base">Yearly Sales Goal</Label>
                <Input
                  type="number"
                  value={goals.yearly_goal}
                  onChange={(e) => setGoals({...goals, yearly_goal: parseInt(e.target.value) || 0})}
                  className="input-base"
                  data-testid="yearly-goal-input"
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">Monthly tracking only</Label>
                <Switch
                  checked={goals.monthly_tracking_only}
                  onCheckedChange={(checked) => setGoals({...goals, monthly_tracking_only: checked})}
                />
              </div>
              <Button
                onClick={handleSaveGoals}
                disabled={saving}
                variant="outline"
                className="w-full bg-white/5 border-white/10 hover:bg-white/10"
                data-testid="save-goals-btn"
              >
                {saving ? <div className="spinner" /> : 'Save Goals'}
              </Button>
            </div>
          </div>

          {/* Ratios */}
          <div className="card">
            <h2 className="text-xl font-bold mb-6">Performance Ratios</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Write-up Ratio</span>
                <span className="font-bold text-lg">{stats?.ratios?.write_up_ratio || 0}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Close Ratio</span>
                <span className="font-bold text-lg text-green-500">{stats?.ratios?.close_ratio || 0}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Overall Ratio</span>
                <span className="font-bold text-lg">{stats?.ratios?.overall_ratio || 0}%</span>
              </div>
            </div>
          </div>

          {/* YTD Totals */}
          <div className="card">
            <h2 className="text-xl font-bold mb-6">Year to Date</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-lg bg-white/5">
                <p className="text-xs text-zinc-500">Lot Ups</p>
                <p className="text-xl font-bold">{stats?.totals?.lot_ups || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-white/5">
                <p className="text-xs text-zinc-500">Phone Ups</p>
                <p className="text-xl font-bold">{stats?.totals?.phone_ups || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-white/5">
                <p className="text-xs text-zinc-500">Internet</p>
                <p className="text-xl font-bold">{stats?.totals?.internet_leads || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-white/5">
                <p className="text-xs text-zinc-500">Referrals</p>
                <p className="text-xl font-bold">{stats?.totals?.referrals || 0}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
