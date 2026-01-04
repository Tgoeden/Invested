import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';
import { Eye, EyeOff, Car, Shield } from 'lucide-react';

export default function AuthPage({ isAdmin = false }) {
  const navigate = useNavigate();
  const { login, register, adminLogin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Register state
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    dealership: '',
    title: 'Sales Professional'
  });

  // Admin state
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPin, setAdminPin] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(loginEmail, loginPassword);
      toast.success('Welcome back!');
      // Redirect based on onboarding status
      if (!user.onboarding_complete) {
        navigate('/onboarding');
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(registerData);
      toast.success('Account created! Let\'s set up your card.');
      navigate('/onboarding');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await adminLogin(adminUsername, adminPin);
      toast.success('Admin access granted');
      navigate('/admin/dashboard');
    } catch (error) {
      toast.error('Invalid admin credentials');
    } finally {
      setLoading(false);
    }
  };

  if (isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: '#050505' }}>
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold">InVested Partners</h1>
            <p className="text-zinc-500 mt-2">Master Admin Access</p>
          </div>

          <form onSubmit={handleAdminLogin} className="card space-y-4">
            <div>
              <Label className="label-base">Username</Label>
              <Input
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                placeholder="Enter username"
                className="input-base"
                data-testid="admin-username-input"
              />
            </div>
            <div>
              <Label className="label-base">PIN Code</Label>
              <Input
                type="password"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                placeholder="Enter PIN"
                maxLength={4}
                className="input-base"
                data-testid="admin-pin-input"
              />
            </div>
            <Button 
              type="submit" 
              disabled={loading}
              className="btn-primary w-full"
              data-testid="admin-login-btn"
            >
              {loading ? <div className="spinner" /> : 'Access Admin Panel'}
            </Button>
          </form>

          <button
            onClick={() => navigate('/auth')}
            className="btn-ghost w-full mt-4"
          >
            Back to Salesperson Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: '#050505' }}>
      <div className="w-full max-w-sm">
        {/* Logo & Branding */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center mx-auto mb-4 glow-primary">
            <Car className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">Pace Path</h1>
          <p className="text-zinc-500 mt-2">Move forward at your own pace</p>
        </div>

        <Tabs defaultValue="login" className="animate-slide-up">
          <TabsList className="grid w-full grid-cols-2 mb-6 bg-zinc-900 rounded-xl p-1">
            <TabsTrigger 
              value="login"
              className="rounded-lg data-[state=active]:bg-zinc-800"
              data-testid="login-tab"
            >
              Sign In
            </TabsTrigger>
            <TabsTrigger 
              value="register"
              className="rounded-lg data-[state=active]:bg-zinc-800"
              data-testid="register-tab"
            >
              Create Account
            </TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <form onSubmit={handleLogin} className="card space-y-4">
              <div>
                <Label className="label-base">Email</Label>
                <Input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="input-base"
                  required
                  data-testid="login-email-input"
                />
              </div>
              <div>
                <Label className="label-base">Password</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="input-base pr-12"
                    required
                    data-testid="login-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <Button 
                type="submit" 
                disabled={loading}
                className="btn-primary w-full"
                data-testid="login-submit-btn"
              >
                {loading ? <div className="spinner" /> : 'Sign In'}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="register">
            <form onSubmit={handleRegister} className="card space-y-4">
              <div>
                <Label className="label-base">Full Name *</Label>
                <Input
                  value={registerData.name}
                  onChange={(e) => setRegisterData({...registerData, name: e.target.value})}
                  placeholder="John Smith"
                  className="input-base"
                  required
                  data-testid="register-name-input"
                />
              </div>
              <div>
                <Label className="label-base">Email *</Label>
                <Input
                  type="email"
                  value={registerData.email}
                  onChange={(e) => setRegisterData({...registerData, email: e.target.value})}
                  placeholder="your@email.com"
                  className="input-base"
                  required
                  data-testid="register-email-input"
                />
              </div>
              <div>
                <Label className="label-base">Password *</Label>
                <Input
                  type="password"
                  value={registerData.password}
                  onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
                  placeholder="Create password"
                  className="input-base"
                  required
                  data-testid="register-password-input"
                />
              </div>
              <div>
                <Label className="label-base">Phone Number *</Label>
                <Input
                  type="tel"
                  value={registerData.phone}
                  onChange={(e) => setRegisterData({...registerData, phone: e.target.value})}
                  placeholder="(555) 123-4567"
                  className="input-base"
                  required
                  data-testid="register-phone-input"
                />
              </div>
              <div>
                <Label className="label-base">Dealership</Label>
                <Input
                  value={registerData.dealership}
                  onChange={(e) => setRegisterData({...registerData, dealership: e.target.value})}
                  placeholder="Premium Auto Group"
                  className="input-base"
                  data-testid="register-dealership-input"
                />
              </div>
              <div>
                <Label className="label-base">Title</Label>
                <Input
                  value={registerData.title}
                  onChange={(e) => setRegisterData({...registerData, title: e.target.value})}
                  placeholder="Sales Professional"
                  className="input-base"
                  data-testid="register-title-input"
                />
              </div>
              <Button 
                type="submit" 
                disabled={loading}
                className="btn-primary w-full"
                data-testid="register-submit-btn"
              >
                {loading ? <div className="spinner" /> : 'Create Account'}
              </Button>
              <p className="text-xs text-zinc-500 text-center">
                $99 setup fee + $37/month (first month free)
              </p>
            </form>
          </TabsContent>
        </Tabs>

        {/* Admin Link */}
        <button
          onClick={() => navigate('/admin')}
          className="btn-ghost w-full mt-6 text-xs text-zinc-600"
        >
          Platform Admin Access
        </button>
      </div>
    </div>
  );
}
