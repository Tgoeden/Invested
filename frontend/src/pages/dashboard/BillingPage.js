import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { CreditCard, AlertTriangle, CheckCircle, Clock, ExternalLink } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { toast } from 'sonner';

export default function BillingPage() {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    loadPaymentHistory();
  }, []);

  const loadPaymentHistory = async () => {
    try {
      const data = await api.getPaymentHistory();
      setHistory(data);
    } catch (error) {
      console.error('Failed to load payment history');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSetupPayment = async () => {
    setLoading(true);
    try {
      const { url } = await api.createSetupCheckout();
      window.location.href = url;
    } catch (error) {
      toast.error('Failed to create checkout session');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscriptionPayment = async () => {
    setLoading(true);
    try {
      const { url } = await api.createSubscriptionCheckout();
      window.location.href = url;
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create checkout session');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'paid':
        return <span className="flex items-center gap-1 text-green-500"><CheckCircle className="w-4 h-4" /> Paid</span>;
      case 'pending':
        return <span className="flex items-center gap-1 text-yellow-500"><Clock className="w-4 h-4" /> Pending</span>;
      case 'failed':
        return <span className="flex items-center gap-1 text-red-500"><AlertTriangle className="w-4 h-4" /> Failed</span>;
      default:
        return <span className="text-zinc-500">{status}</span>;
    }
  };

  return (
    <div className="max-w-3xl space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Billing & Subscription</h1>
        <p className="text-zinc-500 mt-1">Manage your subscription and payments</p>
      </div>

      {/* Current Plan */}
      <div className="card">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold">Current Plan</h2>
            <p className="text-sm text-zinc-500 mt-1">AutoConnect Pro</p>
          </div>
          <div className={`px-3 py-1.5 rounded-full text-sm font-medium
            ${user?.subscription_status === 'active' ? 'bg-green-500/20 text-green-500' :
              user?.subscription_status === 'grace' ? 'bg-yellow-500/20 text-yellow-500' :
              user?.subscription_status === 'suspended' ? 'bg-red-500/20 text-red-500' :
              'bg-zinc-500/20 text-zinc-500'}`}>
            {user?.subscription_status === 'active' ? 'Active' :
             user?.subscription_status === 'grace' ? 'Grace Period' :
             user?.subscription_status === 'suspended' ? 'Suspended' : 'Setup Required'}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <div className="p-4 rounded-xl bg-white/5">
            <p className="text-sm text-zinc-500 mb-1">Setup Fee</p>
            <p className="text-2xl font-bold">$99</p>
            <p className="text-xs text-zinc-600 mt-1">One-time payment</p>
            {user?.setup_fee_paid ? (
              <span className="inline-flex items-center gap-1 mt-2 text-green-500 text-sm">
                <CheckCircle className="w-4 h-4" /> Paid
              </span>
            ) : (
              <Button
                onClick={handleSetupPayment}
                disabled={loading}
                className="mt-3 w-full btn-primary"
                data-testid="pay-setup-btn"
              >
                {loading ? <div className="spinner" /> : 'Pay Setup Fee'}
              </Button>
            )}
          </div>

          <div className="p-4 rounded-xl bg-white/5">
            <p className="text-sm text-zinc-500 mb-1">Monthly Subscription</p>
            <p className="text-2xl font-bold">$37<span className="text-base font-normal text-zinc-500">/mo</span></p>
            <p className="text-xs text-zinc-600 mt-1">First month free</p>
            {user?.setup_fee_paid && user?.subscription_status !== 'active' && (
              <Button
                onClick={handleSubscriptionPayment}
                disabled={loading}
                className="mt-3 w-full btn-primary"
                data-testid="pay-subscription-btn"
              >
                {loading ? <div className="spinner" /> : 'Subscribe Now'}
              </Button>
            )}
            {user?.subscription_status === 'active' && user?.subscription_end_date && (
              <p className="mt-2 text-sm text-zinc-500">
                Next billing: {new Date(user.subscription_end_date).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>

        {/* Features */}
        <div className="border-t border-white/5 pt-6">
          <h3 className="font-semibold mb-4">What's Included</h3>
          <ul className="grid md:grid-cols-2 gap-3">
            {[
              'Fully customizable digital business card',
              'Customer "Journey to the Sale" wizard',
              'Private sales performance tracker',
              'Customer management dashboard',
              'QR code & link sharing',
              'PWA with offline support',
              'Real-time customer tracking',
              'Unlimited customers'
            ].map((feature, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-zinc-400">
                <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Grace Period Warning */}
      {user?.subscription_status === 'grace' && (
        <div className="card bg-yellow-500/10 border-yellow-500/20">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-yellow-500 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-yellow-500">Payment Required</h3>
              <p className="text-sm text-zinc-400 mt-1">
                Your payment failed. You have 5 days to update your payment method before your account is suspended.
              </p>
              <Button
                onClick={handleSubscriptionPayment}
                className="mt-3 bg-yellow-500 hover:bg-yellow-600 text-black"
                size="sm"
              >
                Update Payment
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Suspended Warning */}
      {user?.subscription_status === 'suspended' && (
        <div className="card bg-red-500/10 border-red-500/20">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-red-500">Account Suspended</h3>
              <p className="text-sm text-zinc-400 mt-1">
                Your subscription payment was not received. Your app and customer access has been suspended.
                Please contact InVested Partners to restore access.
              </p>
              <p className="text-sm font-semibold text-white mt-2">
                📞 Call or Text: 970-405-8228
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Payment History */}
      <div className="card">
        <h2 className="text-xl font-bold mb-6">Payment History</h2>
        {loadingHistory ? (
          <div className="flex justify-center py-8">
            <div className="spinner" />
          </div>
        ) : history.length > 0 ? (
          <div className="space-y-3">
            {history.map((payment) => (
              <div 
                key={payment.id}
                className="flex items-center justify-between p-4 rounded-xl bg-white/5"
              >
                <div>
                  <p className="font-semibold capitalize">
                    {payment.payment_type === 'setup' ? 'Setup Fee' : 'Monthly Subscription'}
                  </p>
                  <p className="text-sm text-zinc-500">
                    {new Date(payment.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">${payment.amount.toFixed(2)}</p>
                  {getStatusBadge(payment.status)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-zinc-500 py-8">No payment history</p>
        )}
      </div>
    </div>
  );
}
