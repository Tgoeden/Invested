import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { User, Key, Smartphone, Trash2, Save, Download } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { toast } from 'sonner';

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [appName, setAppName] = useState(user?.app_name || '');
  const [pin, setPin] = useState(user?.pin || '1234');
  const [saving, setSaving] = useState(false);

  const handleSaveAppName = async () => {
    setSaving(true);
    try {
      await api.updateAppName(appName);
      await refreshUser();
      toast.success('App name updated!');
    } catch (error) {
      toast.error('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePin = async () => {
    if (pin.length !== 4 || !/^\d+$/.test(pin)) {
      toast.error('PIN must be 4 digits');
      return;
    }
    setSaving(true);
    try {
      await api.updatePin(pin);
      await refreshUser();
      toast.success('PIN updated!');
    } catch (error) {
      toast.error('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDemo = async () => {
    try {
      await api.seedDemoData();
      toast.success('Demo data created!');
    } catch (error) {
      toast.error('Failed to seed demo data');
    }
  };

  const handleClearDemo = async () => {
    if (!window.confirm('Are you sure you want to delete all demo data?')) return;
    try {
      await api.clearDemoData();
      toast.success('Demo data cleared!');
    } catch (error) {
      toast.error('Failed to clear demo data');
    }
  };

  return (
    <div className="max-w-2xl space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Settings</h1>
        <p className="text-zinc-500 mt-1">Manage your app settings</p>
      </div>

      {/* App Identity */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
            <Smartphone className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h2 className="font-bold">App Identity</h2>
            <p className="text-sm text-zinc-500">Customize how your app appears when installed</p>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <Label className="label-base">App Name</Label>
            <Input
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="My Auto Sales"
              className="input-base"
              data-testid="app-name-input"
            />
            <p className="text-xs text-zinc-600 mt-1">This appears on the home screen when installed</p>
          </div>
          <Button
            onClick={handleSaveAppName}
            disabled={saving}
            className="btn-primary"
            data-testid="save-app-name-btn"
          >
            {saving ? <div className="spinner" /> : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save App Name
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Dashboard PIN */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
            <Key className="w-5 h-5 text-purple-500" />
          </div>
          <div>
            <h2 className="font-bold">Dashboard Access PIN</h2>
            <p className="text-sm text-zinc-500">Secure your dashboard with a 4-digit PIN</p>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <Label className="label-base">4-Digit PIN</Label>
            <Input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value.slice(0, 4))}
              placeholder="1234"
              maxLength={4}
              className="input-base max-w-32"
              data-testid="pin-input"
            />
            <p className="text-xs text-zinc-600 mt-1">Tap your logo 5 times to access dashboard, then enter this PIN</p>
          </div>
          <Button
            onClick={handleSavePin}
            disabled={saving}
            variant="outline"
            className="bg-white/5 border-white/10 hover:bg-white/10"
            data-testid="save-pin-btn"
          >
            {saving ? <div className="spinner" /> : 'Update PIN'}
          </Button>
        </div>
      </div>

      {/* PWA Installation Instructions */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
            <Download className="w-5 h-5 text-green-500" />
          </div>
          <div>
            <h2 className="font-bold">Install as App</h2>
            <p className="text-sm text-zinc-500">Add to home screen for quick access</p>
          </div>
        </div>
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-white/5">
            <h3 className="font-semibold mb-2">iPhone (Safari)</h3>
            <ol className="text-sm text-zinc-400 space-y-1 list-decimal list-inside">
              <li>Tap the Share button (square with arrow)</li>
              <li>Scroll down and tap "Add to Home Screen"</li>
              <li>Tap "Add" to confirm</li>
            </ol>
          </div>
          <div className="p-4 rounded-lg bg-white/5">
            <h3 className="font-semibold mb-2">Android (Chrome)</h3>
            <ol className="text-sm text-zinc-400 space-y-1 list-decimal list-inside">
              <li>Tap the three dots menu</li>
              <li>Tap "Add to Home Screen" or "Install App"</li>
              <li>Tap "Add" to confirm</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Demo Data Management */}
      <div className="card border-yellow-500/20">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
            <User className="w-5 h-5 text-yellow-500" />
          </div>
          <div>
            <h2 className="font-bold">Demo Data</h2>
            <p className="text-sm text-zinc-500">Manage test data for development</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button
            onClick={handleSeedDemo}
            variant="outline"
            className="bg-white/5 border-white/10 hover:bg-white/10"
            data-testid="seed-demo-btn"
          >
            Create Demo Data
          </Button>
          <Button
            onClick={handleClearDemo}
            variant="outline"
            className="bg-red-500/10 border-red-500/30 text-red-500 hover:bg-red-500/20"
            data-testid="clear-demo-btn"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Clear Demo Data
          </Button>
        </div>
      </div>

      {/* Account Info */}
      <div className="card">
        <h2 className="font-bold mb-4">Account Information</h2>
        <div className="space-y-3">
          <div className="flex justify-between items-center p-3 rounded-lg bg-white/5">
            <span className="text-zinc-500">Name</span>
            <span className="font-semibold">{user?.name}</span>
          </div>
          <div className="flex justify-between items-center p-3 rounded-lg bg-white/5">
            <span className="text-zinc-500">Email</span>
            <span className="font-semibold">{user?.email}</span>
          </div>
          <div className="flex justify-between items-center p-3 rounded-lg bg-white/5">
            <span className="text-zinc-500">Dealership</span>
            <span className="font-semibold">{user?.dealership || '-'}</span>
          </div>
          <div className="flex justify-between items-center p-3 rounded-lg bg-white/5">
            <span className="text-zinc-500">User ID</span>
            <span className="font-mono text-sm">{user?.id?.slice(0, 8)}...</span>
          </div>
        </div>
      </div>
    </div>
  );
}
