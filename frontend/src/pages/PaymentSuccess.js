import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/button';

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('checking');
  const [attempts, setAttempts] = useState(0);
  const maxAttempts = 5;

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      pollPaymentStatus(sessionId);
    } else {
      setStatus('error');
    }
  }, [searchParams]);

  const pollPaymentStatus = async (sessionId) => {
    if (attempts >= maxAttempts) {
      setStatus('timeout');
      return;
    }

    try {
      const result = await api.getPaymentStatus(sessionId);
      
      if (result.payment_status === 'paid') {
        setStatus('success');
      } else if (result.status === 'expired') {
        setStatus('expired');
      } else {
        // Keep polling
        setAttempts(prev => prev + 1);
        setTimeout(() => pollPaymentStatus(sessionId), 2000);
      }
    } catch (error) {
      console.error('Error checking payment:', error);
      setAttempts(prev => prev + 1);
      setTimeout(() => pollPaymentStatus(sessionId), 2000);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: '#050505' }}>
      <div className="card max-w-md w-full text-center">
        {status === 'checking' && (
          <>
            <Loader2 className="w-16 h-16 text-blue-500 mx-auto mb-4 animate-spin" />
            <h1 className="text-2xl font-bold mb-2">Processing Payment</h1>
            <p className="text-zinc-500">Please wait while we confirm your payment...</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Payment Successful!</h1>
            <p className="text-zinc-500 mb-6">
              Your subscription is now active. You're ready to start connecting with customers.
            </p>
            <Button
              onClick={() => navigate('/dashboard')}
              className="btn-primary w-full"
              data-testid="go-to-dashboard-btn"
            >
              Go to Dashboard
            </Button>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-10 h-10 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Something Went Wrong</h1>
            <p className="text-zinc-500 mb-6">
              We couldn't verify your payment. Please try again or contact support.
            </p>
            <Button
              onClick={() => navigate('/dashboard/billing')}
              className="btn-primary w-full"
            >
              Return to Billing
            </Button>
          </>
        )}

        {status === 'expired' && (
          <>
            <div className="w-20 h-20 rounded-full bg-yellow-500/20 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-10 h-10 text-yellow-500" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Session Expired</h1>
            <p className="text-zinc-500 mb-6">
              Your payment session has expired. Please try again.
            </p>
            <Button
              onClick={() => navigate('/dashboard/billing')}
              className="btn-primary w-full"
            >
              Return to Billing
            </Button>
          </>
        )}

        {status === 'timeout' && (
          <>
            <div className="w-20 h-20 rounded-full bg-yellow-500/20 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-10 h-10 text-yellow-500" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Verification Timeout</h1>
            <p className="text-zinc-500 mb-6">
              Payment verification is taking longer than expected. 
              Your payment may still be processing. Check your dashboard for status updates.
            </p>
            <Button
              onClick={() => navigate('/dashboard/billing')}
              className="btn-primary w-full"
            >
              Go to Dashboard
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
