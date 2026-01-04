import { useState, useEffect } from 'react';
import { Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { 
  LayoutDashboard, CreditCard, Users, Target, Palette, 
  Settings, LogOut, Menu, X, Eye, Share2, QrCode, ChevronRight
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

// Dashboard Sub-pages
import DashboardHome from './dashboard/DashboardHome';
import CardEditor from './dashboard/CardEditor';
import CustomerList from './dashboard/CustomerList';
import SalesTracker from './dashboard/SalesTracker';
import BillingPage from './dashboard/BillingPage';
import SettingsPage from './dashboard/SettingsPage';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Overview', end: true },
  { path: '/dashboard/card', icon: Palette, label: 'Card Design' },
  { path: '/dashboard/customers', icon: Users, label: 'Customers' },
  { path: '/dashboard/sales', icon: Target, label: 'Sales Tracker' },
  { path: '/dashboard/billing', icon: CreditCard, label: 'Billing' },
  { path: '/dashboard/settings', icon: Settings, label: 'Settings' },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/auth');
    toast.success('Logged out successfully');
  };

  const handlePreview = () => {
    window.open(`/card/${user?.id}`, '_blank');
  };

  return (
    <div className="min-h-screen flex" style={{ background: '#050505' }}>
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-64 bg-zinc-900/95 backdrop-blur-xl border-r border-white/5
        transform transition-transform duration-300 ease-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-white/5">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold">AutoConnect</h1>
              <button 
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-2 rounded-lg hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-zinc-500 mt-1 truncate">{user?.name}</p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map(({ path, icon: Icon, label, end }) => (
              <NavLink
                key={path}
                to={path}
                end={end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `
                  flex items-center gap-3 px-4 py-3 rounded-xl transition-colors
                  ${isActive 
                    ? 'bg-blue-500/10 text-blue-500' 
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'}
                `}
                data-testid={`nav-${label.toLowerCase().replace(' ', '-')}`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Quick Actions */}
          <div className="p-4 border-t border-white/5 space-y-2">
            <Button
              onClick={handlePreview}
              variant="outline"
              className="w-full justify-start gap-2 bg-white/5 border-white/10 hover:bg-white/10"
              data-testid="preview-card-btn"
            >
              <Eye className="w-4 h-4" />
              Preview Card
            </Button>
            <Button
              onClick={handleLogout}
              variant="ghost"
              className="w-full justify-start gap-2 text-zinc-500 hover:text-white hover:bg-white/5"
              data-testid="logout-btn"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-h-screen overflow-x-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-zinc-900/95 backdrop-blur-xl border-b border-white/5 px-4 py-3">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-lg hover:bg-white/5"
              data-testid="mobile-menu-btn"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="font-bold">AutoConnect</h1>
            <Button
              onClick={handlePreview}
              size="sm"
              variant="ghost"
              className="p-2"
            >
              <Eye className="w-5 h-5" />
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-4 lg:p-8">
          <Routes>
            <Route index element={<DashboardHome />} />
            <Route path="card" element={<CardEditor />} />
            <Route path="customers" element={<CustomerList />} />
            <Route path="sales" element={<SalesTracker />} />
            <Route path="billing" element={<BillingPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
