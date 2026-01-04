import { useParams, useLocation } from 'react-router-dom';
import { AlertTriangle, Phone, MessageSquare } from 'lucide-react';

export default function SuspendedPage() {
  const { salespersonId } = useParams();
  const location = useLocation();
  const { phone, name } = location.state || {};

  return (
    <div className="suspended-overlay">
      <div className="max-w-md w-full text-center animate-fade-in">
        <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="w-10 h-10 text-red-500" />
        </div>
        
        <h1 className="text-3xl font-bold mb-4">App Temporarily Unavailable</h1>
        
        <p className="text-zinc-400 mb-8 leading-relaxed">
          This app is currently unavailable.
          <br />
          Please reach out to me and let me know so I can correct it.
        </p>

        {phone && (
          <div className="space-y-3">
            <p className="text-sm text-zinc-500 uppercase tracking-wider mb-4">Contact {name || 'Salesperson'}</p>
            
            <a 
              href={`tel:${phone}`}
              className="flex items-center justify-center gap-3 p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
              data-testid="suspended-call-btn"
            >
              <Phone className="w-5 h-5 text-blue-500" />
              <span className="font-semibold">{phone}</span>
            </a>
            
            <a 
              href={`sms:${phone}`}
              className="flex items-center justify-center gap-3 p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
              data-testid="suspended-text-btn"
            >
              <MessageSquare className="w-5 h-5 text-green-500" />
              <span className="font-semibold">Send Text Message</span>
            </a>
          </div>
        )}

        <p className="text-xs text-zinc-600 mt-12">
          Powered by InVested Partners
        </p>
      </div>
    </div>
  );
}
