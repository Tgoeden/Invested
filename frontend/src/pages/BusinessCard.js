import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { Phone, Mail, Globe, MessageSquare, MapPin, Facebook, Instagram, Linkedin, Twitter, Share2, QrCode, ChevronRight, AlertTriangle, Lock, Download } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';

const PinModal = ({ isOpen, onClose, onSuccess, correctPin }) => {
  const [pin, setPin] = useState(['', '', '', '']);
  const inputRefs = [useRef(), useRef(), useRef(), useRef()];

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    
    const newPin = [...pin];
    newPin[index] = value.slice(-1);
    setPin(newPin);

    if (value && index < 3) {
      inputRefs[index + 1].current?.focus();
    }

    if (newPin.every(d => d !== '') && newPin.join('') === correctPin) {
      onSuccess();
    } else if (newPin.every(d => d !== '')) {
      toast.error('Incorrect PIN');
      setPin(['', '', '', '']);
      inputRefs[0].current?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  };

  useEffect(() => {
    if (isOpen) {
      setPin(['', '', '', '']);
      setTimeout(() => inputRefs[0].current?.focus(), 100);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center text-xl">Enter Dashboard PIN</DialogTitle>
        </DialogHeader>
        <div className="pin-input mt-6">
          {pin.map((digit, i) => (
            <input
              key={i}
              ref={inputRefs[i]}
              type="password"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className="pin-digit"
              data-testid={`pin-digit-${i}`}
            />
          ))}
        </div>
        <p className="text-center text-zinc-500 text-sm mt-4">
          Tap your logo 5 times to access dashboard
        </p>
      </DialogContent>
    </Dialog>
  );
};

const ShareModal = ({ isOpen, onClose, shareUrl, salespersonName }) => {
  const handleShare = async (method) => {
    switch (method) {
      case 'copy':
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Link copied to clipboard!');
        break;
      case 'qr':
        // QR is already shown
        break;
      case 'sms':
        window.open(`sms:?body=Check out my digital business card: ${shareUrl}`);
        break;
      case 'email':
        window.open(`mailto:?subject=My Digital Business Card&body=Hi! Here's my digital business card: ${shareUrl}`);
        break;
      default:
        if (navigator.share) {
          try {
            await navigator.share({
              title: `${salespersonName}'s Business Card`,
              url: shareUrl
            });
          } catch (err) {
            console.log('Share cancelled');
          }
        }
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center text-xl">Share My Card</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-6 mt-4">
          <div className="qr-container">
            <QRCodeSVG value={shareUrl} size={180} level="H" />
          </div>
          <div className="grid grid-cols-2 gap-3 w-full">
            <Button
              variant="outline"
              className="h-12 bg-white/5 border-white/10 hover:bg-white/10"
              onClick={() => handleShare('copy')}
              data-testid="share-copy-btn"
            >
              Copy Link
            </Button>
            <Button
              variant="outline"
              className="h-12 bg-white/5 border-white/10 hover:bg-white/10"
              onClick={() => handleShare('sms')}
              data-testid="share-sms-btn"
            >
              Text
            </Button>
            <Button
              variant="outline"
              className="h-12 bg-white/5 border-white/10 hover:bg-white/10"
              onClick={() => handleShare('email')}
              data-testid="share-email-btn"
            >
              Email
            </Button>
            {navigator.share && (
              <Button
                variant="outline"
                className="h-12 bg-white/5 border-white/10 hover:bg-white/10"
                onClick={() => handleShare('native')}
                data-testid="share-native-btn"
              >
                More...
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const PurposeModal = ({ isOpen, onClose, statement, buttonText }) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-xl">{buttonText}</DialogTitle>
        </DialogHeader>
        <div className="mt-4 space-y-4">
          <p className="text-zinc-300 whitespace-pre-line leading-relaxed">
            {statement}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const InstallModal = ({ isOpen, onClose, logoUrl }) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center text-xl">Install Pace Path</DialogTitle>
        </DialogHeader>
        <div className="mt-4 space-y-4">
          {logoUrl && (
            <div className="flex justify-center mb-4">
              <img src={logoUrl} alt="App Icon" className="w-20 h-20 rounded-2xl object-cover" />
            </div>
          )}
          <div className="p-4 rounded-lg bg-white/5">
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <span className="text-lg">📱</span> iPhone (Safari)
            </h3>
            <ol className="text-sm text-zinc-400 space-y-1 list-decimal list-inside">
              <li>Tap the Share button (square with arrow)</li>
              <li>Scroll down and tap "Add to Home Screen"</li>
              <li>Tap "Add" to confirm</li>
            </ol>
          </div>
          <div className="p-4 rounded-lg bg-white/5">
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <span className="text-lg">🤖</span> Android (Chrome)
            </h3>
            <ol className="text-sm text-zinc-400 space-y-1 list-decimal list-inside">
              <li>Tap the three dots menu (⋮)</li>
              <li>Tap "Add to Home Screen" or "Install App"</li>
              <li>Tap "Add" to confirm</li>
            </ol>
          </div>
          <p className="text-xs text-zinc-500 text-center">
            The app will appear on your home screen with quick access to this card
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const StartJourneyModal = ({ isOpen, onClose, onSubmit }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter your name');
      return;
    }
    onSubmit({ name, phone });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center text-xl">Start Your Journey</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="label-base">Your Name *</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="input-base"
              data-testid="journey-name-input"
            />
          </div>
          <div>
            <label className="label-base">Phone (Optional)</label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Your phone number"
              className="input-base"
              data-testid="journey-phone-input"
            />
          </div>
          <Button type="submit" className="btn-primary w-full" data-testid="start-journey-btn">
            Begin Journey
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default function BusinessCard() {
  const { salespersonId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [cardData, setCardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tapCount, setTapCount] = useState(0);
  const [lastTapTime, setLastTapTime] = useState(0);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showPurposeModal, setShowPurposeModal] = useState(false);
  const [showJourneyModal, setShowJourneyModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [notSubscribed, setNotSubscribed] = useState(false);

  // Set up dynamic manifest for PWA
  useEffect(() => {
    // Update manifest link to use dynamic manifest from API
    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (manifestLink && salespersonId) {
      const apiUrl = process.env.REACT_APP_BACKEND_URL;
      manifestLink.href = `${apiUrl}/api/manifest/${salespersonId}`;
    }
    
    return () => {
      // Reset to default manifest when leaving
      if (manifestLink) {
        manifestLink.href = '/manifest.json';
      }
    };
  }, [salespersonId]);

  useEffect(() => {
    loadCardData();
  }, [salespersonId, searchParams]);

  const loadCardData = async () => {
    try {
      // Check if this is a preview request (owner viewing their own card)
      const isPreview = searchParams.get('preview') === 'true';
      const data = await api.getCardConfig(salespersonId, isPreview);
      
      if (data.suspended) {
        navigate(`/suspended/${salespersonId}`, { state: { phone: data.phone, name: data.name } });
        return;
      }
      
      if (data.not_subscribed && !isPreview) {
        setNotSubscribed(true);
        setCardData({ name: data.name });
        setLoading(false);
        return;
      }
      
      setIsPreviewMode(data.is_preview || false);
      setCardData(data);
    } catch (error) {
      toast.error('Failed to load card');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoTap = () => {
    const now = Date.now();
    if (now - lastTapTime > 3000) {
      setTapCount(1);
    } else {
      setTapCount(prev => prev + 1);
    }
    setLastTapTime(now);

    if (tapCount >= 4) {
      setShowPinModal(true);
      setTapCount(0);
    }
  };

  const handlePinSuccess = () => {
    setShowPinModal(false);
    // Store token for the salesperson to access their dashboard
    // For now, redirect to login page with salesperson context
    // The user needs to be logged in as that salesperson to access dashboard
    navigate('/auth', { state: { fromCard: true, salespersonId } });
  };

  const handleStartJourney = async (data) => {
    try {
      const result = await api.registerCustomer(salespersonId, data);
      toast.success('Journey started!');
      setShowJourneyModal(false);
      navigate(`/journey/${salespersonId}/${result.id}`);
    } catch (error) {
      toast.error('Failed to start journey');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#050505' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!cardData) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#050505' }}>
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <p className="text-zinc-400">Card not found</p>
        </div>
      </div>
    );
  }

  // Show not subscribed page for public visitors
  if (notSubscribed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: '#050505' }}>
        <div className="text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-yellow-500/20 flex items-center justify-center mx-auto mb-6">
            <Lock className="w-10 h-10 text-yellow-500" />
          </div>
          <h1 className="text-2xl font-bold mb-4">Card Not Yet Active</h1>
          <p className="text-zinc-400 mb-6">
            {cardData.name}'s digital business card is currently being set up and is not yet available for sharing.
          </p>
          <p className="text-sm text-zinc-600">
            If you're the owner, log in to complete your subscription and activate your card.
          </p>
          <button
            onClick={() => navigate('/auth')}
            className="btn-primary mt-6"
          >
            Owner Login
          </button>
        </div>
      </div>
    );
  }

  const { card_config: config, journey_config: journey } = cardData;
  const design = config?.design || {};
  const contact = config?.contact || {};
  const buttons = config?.custom_buttons || [];
  const shareUrl = `${window.location.origin}/card/${salespersonId}`;

  const getTextureClass = (texture) => {
    switch (texture) {
      case 'carbon_fiber': return 'texture-carbon';
      case 'leather': return 'texture-leather';
      case 'brushed_metal': return 'texture-metal';
      default: return '';
    }
  };

  // Check if sharing/journey should be blocked (preview mode = not subscribed owner)
  const canShare = !isPreviewMode;
  const canStartJourney = !isPreviewMode;

  return (
    <div 
      className="min-h-screen"
      style={{ backgroundColor: design.background_color || '#050505' }}
    >
      {/* Preview Mode Banner */}
      {isPreviewMode && (
        <div className="sticky top-0 z-50 bg-yellow-500 text-black px-4 py-2 text-center text-sm font-medium">
          <Lock className="w-4 h-4 inline mr-2" />
          Preview Mode - Complete your subscription to share this card
        </div>
      )}
      {/* Background Texture Overlay */}
      {design.border_texture && (
        <div 
          className={`fixed inset-0 opacity-10 pointer-events-none ${getTextureClass(design.border_texture)}`}
        />
      )}

      <div className="card-container animate-fade-in relative z-10">
        {/* Header with Logo */}
        <div className="flex justify-between items-start mb-8 pt-4">
          <div 
            className="tap-area"
            onClick={handleLogoTap}
            data-testid="logo-tap-area"
          >
            {design.logo_url ? (
              <img 
                src={design.logo_url} 
                alt="Logo" 
                className="h-16 w-auto object-contain"
              />
            ) : design.profile_photo_url ? (
              <img 
                src={design.profile_photo_url} 
                alt={cardData.name}
                className="w-16 h-16 rounded-full object-cover border-2"
                style={{ borderColor: design.accent_color || '#3b82f6' }}
              />
            ) : (
              <div 
                className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold"
                style={{ 
                  backgroundColor: design.accent_color || '#3b82f6',
                  color: '#fff'
                }}
              >
                {cardData.name?.charAt(0) || 'A'}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setShowInstallModal(true)}
              className="p-3 rounded-full bg-white/5 hover:bg-white/10 transition-colors"
              data-testid="install-btn"
              title="Install App"
            >
              <Download className="w-5 h-5" style={{ color: design.accent_color || '#3b82f6' }} />
            </button>
            <button 
              onClick={() => canShare ? setShowShareModal(true) : toast.error('Complete subscription to share')}
              className={`p-3 rounded-full transition-colors ${canShare ? 'bg-white/5 hover:bg-white/10' : 'bg-white/5 opacity-50 cursor-not-allowed'}`}
              data-testid="share-btn"
            >
              <Share2 className="w-5 h-5" style={{ color: design.accent_color || '#3b82f6' }} />
            </button>
          </div>
        </div>

        {/* Name & Title */}
        <div className="mb-8 animate-slide-up stagger-1" style={{ opacity: 0 }}>
          <h1 
            className="text-4xl font-black tracking-tight mb-2"
            style={{ color: design.text_color || '#ffffff' }}
          >
            {cardData.name}
          </h1>
          <p 
            className="text-lg"
            style={{ color: design.secondary_text_color || '#a1a1aa' }}
          >
            {cardData.title}
          </p>
          {cardData.dealership && (
            <p 
              className="text-sm mt-1"
              style={{ color: design.secondary_text_color || '#a1a1aa' }}
            >
              {cardData.dealership}
            </p>
          )}
        </div>

        {/* Purpose Statement Button */}
        <button
          onClick={() => setShowPurposeModal(true)}
          className="w-full mb-6 p-4 rounded-xl border flex items-center justify-between animate-slide-up stagger-2 card-interactive"
          style={{ 
            borderColor: `${design.accent_color || '#3b82f6'}40`,
            backgroundColor: `${design.accent_color || '#3b82f6'}10`,
            opacity: 0
          }}
          data-testid="purpose-btn"
        >
          <span style={{ color: design.accent_color || '#3b82f6' }} className="font-semibold">
            {config?.purpose_button_text || 'Why This App Exists'}
          </span>
          <ChevronRight className="w-5 h-5" style={{ color: design.accent_color || '#3b82f6' }} />
        </button>

        {/* Contact Buttons */}
        <div className="space-y-3 mb-8 animate-slide-up stagger-3" style={{ opacity: 0 }}>
          {contact.phone && (
            <a 
              href={`tel:${contact.phone}`}
              className="flex items-center gap-4 p-4 rounded-xl glass-light card-interactive"
              data-testid="call-btn"
            >
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${design.accent_color || '#3b82f6'}20` }}
              >
                <Phone className="w-5 h-5" style={{ color: design.accent_color || '#3b82f6' }} />
              </div>
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">Call</p>
                <p className="font-semibold">{contact.phone}</p>
              </div>
            </a>
          )}

          {contact.phone && (
            <a 
              href={`sms:${contact.phone}`}
              className="flex items-center gap-4 p-4 rounded-xl glass-light card-interactive"
              data-testid="text-btn"
            >
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${design.accent_color || '#3b82f6'}20` }}
              >
                <MessageSquare className="w-5 h-5" style={{ color: design.accent_color || '#3b82f6' }} />
              </div>
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">Text</p>
                <p className="font-semibold">{contact.phone}</p>
              </div>
            </a>
          )}

          {contact.email && (
            <a 
              href={`mailto:${contact.email}`}
              className="flex items-center gap-4 p-4 rounded-xl glass-light card-interactive"
              data-testid="email-btn"
            >
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${design.accent_color || '#3b82f6'}20` }}
              >
                <Mail className="w-5 h-5" style={{ color: design.accent_color || '#3b82f6' }} />
              </div>
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">Email</p>
                <p className="font-semibold">{contact.email}</p>
              </div>
            </a>
          )}

          {contact.website && (
            <a 
              href={contact.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-4 rounded-xl glass-light card-interactive"
              data-testid="website-btn"
            >
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${design.accent_color || '#3b82f6'}20` }}
              >
                <Globe className="w-5 h-5" style={{ color: design.accent_color || '#3b82f6' }} />
              </div>
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">Website</p>
                <p className="font-semibold truncate max-w-[200px]">{contact.website.replace(/^https?:\/\//, '')}</p>
              </div>
            </a>
          )}
        </div>

        {/* Custom Buttons */}
        {buttons.length > 0 && (
          <div className="space-y-3 mb-8 animate-slide-up stagger-4" style={{ opacity: 0 }}>
            {buttons.map((btn) => (
              <a
                key={btn.id}
                href={btn.action_type === 'call' ? `tel:${btn.action_value}` : 
                      btn.action_type === 'text' ? `sms:${btn.action_value}` :
                      btn.action_type === 'email' ? `mailto:${btn.action_value}` :
                      btn.action_value}
                target={btn.action_type === 'link' ? '_blank' : undefined}
                rel={btn.action_type === 'link' ? 'noopener noreferrer' : undefined}
                className="block w-full p-4 rounded-xl text-center font-semibold glass-light card-interactive"
                data-testid={`custom-btn-${btn.id}`}
              >
                {btn.label}
              </a>
            ))}
          </div>
        )}

        {/* Social Links */}
        {(contact.facebook || contact.instagram || contact.linkedin || contact.twitter) && (
          <div className="flex justify-center gap-4 mb-8 animate-slide-up stagger-4" style={{ opacity: 0 }}>
            {contact.facebook && (
              <a 
                href={contact.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="w-12 h-12 rounded-full flex items-center justify-center glass-light hover:bg-white/10 transition-colors"
              >
                <Facebook className="w-5 h-5" />
              </a>
            )}
            {contact.instagram && (
              <a 
                href={contact.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="w-12 h-12 rounded-full flex items-center justify-center glass-light hover:bg-white/10 transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
            )}
            {contact.linkedin && (
              <a 
                href={contact.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="w-12 h-12 rounded-full flex items-center justify-center glass-light hover:bg-white/10 transition-colors"
              >
                <Linkedin className="w-5 h-5" />
              </a>
            )}
            {contact.twitter && (
              <a 
                href={contact.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="w-12 h-12 rounded-full flex items-center justify-center glass-light hover:bg-white/10 transition-colors"
              >
                <Twitter className="w-5 h-5" />
              </a>
            )}
          </div>
        )}

        {/* Journey CTA */}
        <div className="mt-auto pt-8 animate-slide-up stagger-5" style={{ opacity: 0 }}>
          <button
            onClick={() => canStartJourney ? setShowJourneyModal(true) : toast.error('Card owner needs to complete subscription')}
            className={`w-full text-lg ${canStartJourney ? 'btn-primary animate-pulse-glow' : 'btn-primary opacity-50 cursor-not-allowed'}`}
            disabled={!canStartJourney}
            data-testid="journey-cta-btn"
          >
            {isPreviewMode ? (
              <>
                <Lock className="w-4 h-4 inline mr-2" />
                Subscribe to Enable
              </>
            ) : (
              `Start Your ${journey?.name || 'Journey'}`
            )}
          </button>
          <p className="text-center text-zinc-500 text-sm mt-3">
            {isPreviewMode ? 'Complete subscription to accept customers' : 'Move forward at your own pace'}
          </p>
        </div>

        {/* Footer */}
        <div className="text-center py-8 mt-8 border-t border-white/5">
          <p className="text-xs text-zinc-600">
            Powered by InVested Partners
          </p>
        </div>
      </div>

      {/* Modals */}
      <PinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={handlePinSuccess}
        correctPin={cardData.pin || '1234'}
      />

      <ShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        shareUrl={shareUrl}
        salespersonName={cardData.name}
      />

      <PurposeModal
        isOpen={showPurposeModal}
        onClose={() => setShowPurposeModal(false)}
        statement={config?.purpose_statement}
        buttonText={config?.purpose_button_text || 'Why This App Exists'}
      />

      <StartJourneyModal
        isOpen={showJourneyModal}
        onClose={() => setShowJourneyModal(false)}
        onSubmit={handleStartJourney}
      />

      <InstallModal
        isOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
        logoUrl={design.logo_url || design.profile_photo_url}
      />
    </div>
  );
}
