import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { 
  ChevronRight, ChevronLeft, Check, Upload, Sparkles, 
  User, Palette, Image, Phone, MessageSquare, Eye,
  Car, Zap, Star
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';

// Premium default template - Carbon fiber with purple/red accents
const DEFAULT_TEMPLATE = {
  design: {
    background_color: "#050505",
    accent_color: "#8b5cf6",      // Purple
    secondary_accent: "#ef4444",   // Red
    text_color: "#ffffff",
    secondary_text_color: "#d4d4d8",
    border_style: "solid",
    border_texture: "carbon_fiber",
    border_thickness: 2,
    border_radius: 16,
    header_font: "Chivo",
    body_font: "Manrope",
    logo_url: "",
    profile_photo_url: "",
    background_image_url: ""
  },
  contact: {
    phone: "",
    phone2: "",
    email: "",
    website: "",
    facebook: "",
    instagram: "",
    linkedin: "",
    twitter: ""
  },
  custom_buttons: [],
  purpose_statement: `I built this app so you don't feel rushed or pressured.

This gives you a place to move forward at your own pace — without constant calls, texts, or trips back in just to 'check in.'

As you move along, the app quietly keeps me updated so when we do talk, we're always on the same page.

I'm here to help you make the right decision when you're ready — not sell you something before you are.`,
  purpose_button_text: "Why This App Exists"
};

// Color presets for easy selection
const COLOR_PRESETS = [
  { name: 'Purple Rush', primary: '#8b5cf6', secondary: '#ef4444' },
  { name: 'Racing Red', primary: '#ef4444', secondary: '#f59e0b' },
  { name: 'Electric Blue', primary: '#3b82f6', secondary: '#06b6d4' },
  { name: 'Emerald Night', primary: '#10b981', secondary: '#14b8a6' },
  { name: 'Gold Standard', primary: '#d4af37', secondary: '#f59e0b' },
  { name: 'Chrome Silver', primary: '#94a3b8', secondary: '#64748b' },
];

const TEXTURE_OPTIONS = [
  { id: 'carbon_fiber', name: 'Carbon Fiber', description: 'Sleek racing aesthetic' },
  { id: 'leather', name: 'Leather', description: 'Premium luxury feel' },
  { id: 'brushed_metal', name: 'Brushed Metal', description: 'Modern industrial' },
  { id: 'none', name: 'None', description: 'Clean solid color' },
];

const STEPS = [
  { id: 'welcome', title: 'Welcome', icon: Sparkles },
  { id: 'info', title: 'Your Info', icon: User },
  { id: 'style', title: 'Style', icon: Palette },
  { id: 'brand', title: 'Brand', icon: Image },
  { id: 'contact', title: 'Contact', icon: Phone },
  { id: 'message', title: 'Message', icon: MessageSquare },
  { id: 'preview', title: 'Preview', icon: Eye },
];

export default function OnboardingWizard() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [config, setConfig] = useState(DEFAULT_TEMPLATE);
  const [userInfo, setUserInfo] = useState({
    name: '',
    title: 'Sales Professional',
    dealership: '',
    phone: ''
  });
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingProfile, setUploadingProfile] = useState(false);
  const logoInputRef = useRef(null);
  const profileInputRef = useRef(null);

  useEffect(() => {
    if (user) {
      setUserInfo({
        name: user.name || '',
        title: user.title || 'Sales Professional',
        dealership: user.dealership || '',
        phone: user.phone || ''
      });
      // Pre-fill contact phone
      setConfig(prev => ({
        ...prev,
        contact: { ...prev.contact, phone: user.phone || '' }
      }));
    }
  }, [user]);

  const updateDesign = (key, value) => {
    setConfig(prev => ({
      ...prev,
      design: { ...prev.design, [key]: value }
    }));
  };

  const updateContact = (key, value) => {
    setConfig(prev => ({
      ...prev,
      contact: { ...prev.contact, [key]: value }
    }));
  };

  const handleImageUpload = async (file, imageType) => {
    if (!file) return;
    
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Use JPEG, PNG, WebP, or GIF');
      return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large. Maximum size is 5MB');
      return;
    }
    
    const setUploading = imageType === 'logo' ? setUploadingLogo : setUploadingProfile;
    setUploading(true);
    
    try {
      const result = await api.uploadImage(file, imageType);
      updateDesign(imageType === 'logo' ? 'logo_url' : 'profile_photo_url', result.url);
      toast.success(`${imageType === 'logo' ? 'Logo' : 'Profile photo'} uploaded!`);
    } catch (error) {
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      // Save the card config
      await api.updateCardConfig(config);
      
      // Mark onboarding as complete
      await api.completeOnboarding();
      await refreshUser();
      
      toast.success('Your Pace Path card is ready!');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const progress = ((currentStep + 1) / STEPS.length) * 100;

  const renderStep = () => {
    switch (STEPS[currentStep].id) {
      case 'welcome':
        return (
          <div className="text-center max-w-lg mx-auto animate-fade-in">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-purple-500 to-red-500 flex items-center justify-center mx-auto mb-8 shadow-lg shadow-purple-500/30">
              <Car className="w-12 h-12 text-white" />
            </div>
            <h1 className="text-4xl font-black mb-4">Welcome to Pace Path</h1>
            <p className="text-xl text-zinc-400 mb-8">
              Let's build your digital business card in just a few minutes
            </p>
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <Zap className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                <p className="text-sm text-zinc-400">Quick Setup</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <Palette className="w-6 h-6 text-red-500 mx-auto mb-2" />
                <p className="text-sm text-zinc-400">Full Customization</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <Star className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
                <p className="text-sm text-zinc-400">Premium Design</p>
              </div>
            </div>
            <p className="text-zinc-500 text-sm">
              We've already set up a premium template for you. Customize it or keep as-is!
            </p>
          </div>
        );

      case 'info':
        return (
          <div className="max-w-md mx-auto animate-fade-in">
            <h2 className="text-2xl font-bold mb-2">Your Information</h2>
            <p className="text-zinc-400 mb-6">This will appear on your digital card</p>
            
            <div className="space-y-4">
              <div>
                <Label className="label-base">Full Name</Label>
                <Input
                  value={userInfo.name}
                  onChange={(e) => setUserInfo({...userInfo, name: e.target.value})}
                  placeholder="John Smith"
                  className="input-base"
                  data-testid="onboard-name-input"
                />
              </div>
              <div>
                <Label className="label-base">Title</Label>
                <Input
                  value={userInfo.title}
                  onChange={(e) => setUserInfo({...userInfo, title: e.target.value})}
                  placeholder="Sales Professional"
                  className="input-base"
                  data-testid="onboard-title-input"
                />
              </div>
              <div>
                <Label className="label-base">Dealership</Label>
                <Input
                  value={userInfo.dealership}
                  onChange={(e) => setUserInfo({...userInfo, dealership: e.target.value})}
                  placeholder="Premium Auto Group"
                  className="input-base"
                  data-testid="onboard-dealership-input"
                />
              </div>
              <div>
                <Label className="label-base">Phone Number</Label>
                <Input
                  value={userInfo.phone}
                  onChange={(e) => {
                    setUserInfo({...userInfo, phone: e.target.value});
                    updateContact('phone', e.target.value);
                  }}
                  placeholder="(555) 123-4567"
                  className="input-base"
                  data-testid="onboard-phone-input"
                />
              </div>
            </div>
          </div>
        );

      case 'style':
        return (
          <div className="max-w-2xl mx-auto animate-fade-in">
            <h2 className="text-2xl font-bold mb-2">Choose Your Style</h2>
            <p className="text-zinc-400 mb-6">Select colors and texture that match your brand</p>
            
            {/* Color Presets */}
            <div className="mb-8">
              <Label className="label-base mb-3 block">Color Theme</Label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => {
                      updateDesign('accent_color', preset.primary);
                      updateDesign('secondary_accent', preset.secondary);
                    }}
                    className={`p-4 rounded-xl border-2 transition-all text-left
                      ${config.design.accent_color === preset.primary 
                        ? 'border-white bg-white/10' 
                        : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
                    data-testid={`color-preset-${preset.name.toLowerCase().replace(' ', '-')}`}
                  >
                    <div className="flex gap-2 mb-2">
                      <div 
                        className="w-8 h-8 rounded-full"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <div 
                        className="w-8 h-8 rounded-full"
                        style={{ backgroundColor: preset.secondary }}
                      />
                    </div>
                    <p className="font-semibold text-sm">{preset.name}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Color Picker */}
            <div className="mb-8">
              <Label className="label-base mb-3 block">Or Pick Custom Colors</Label>
              <div className="flex gap-4">
                <div className="flex-1">
                  <p className="text-xs text-zinc-500 mb-1">Primary</p>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={config.design.accent_color}
                      onChange={(e) => updateDesign('accent_color', e.target.value)}
                      className="w-12 h-10 rounded cursor-pointer bg-transparent"
                    />
                    <Input
                      value={config.design.accent_color}
                      onChange={(e) => updateDesign('accent_color', e.target.value)}
                      className="input-base"
                    />
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-xs text-zinc-500 mb-1">Secondary</p>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={config.design.secondary_accent || '#ef4444'}
                      onChange={(e) => updateDesign('secondary_accent', e.target.value)}
                      className="w-12 h-10 rounded cursor-pointer bg-transparent"
                    />
                    <Input
                      value={config.design.secondary_accent || '#ef4444'}
                      onChange={(e) => updateDesign('secondary_accent', e.target.value)}
                      className="input-base"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Texture Selection */}
            <div>
              <Label className="label-base mb-3 block">Background Texture</Label>
              <div className="grid grid-cols-2 gap-3">
                {TEXTURE_OPTIONS.map((texture) => (
                  <button
                    key={texture.id}
                    onClick={() => updateDesign('border_texture', texture.id)}
                    className={`p-4 rounded-xl border-2 transition-all text-left
                      ${config.design.border_texture === texture.id 
                        ? 'border-white bg-white/10' 
                        : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
                    data-testid={`texture-${texture.id}`}
                  >
                    <p className="font-semibold">{texture.name}</p>
                    <p className="text-xs text-zinc-500">{texture.description}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case 'brand':
        return (
          <div className="max-w-md mx-auto animate-fade-in">
            <h2 className="text-2xl font-bold mb-2">Your Brand</h2>
            <p className="text-zinc-400 mb-6">Upload your logo and photo (optional)</p>
            
            <div className="space-y-6">
              {/* Logo Upload */}
              <div>
                <Label className="label-base mb-2 block">Logo / App Icon</Label>
                <input
                  type="file"
                  ref={logoInputRef}
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => handleImageUpload(e.target.files?.[0], 'logo')}
                  className="hidden"
                />
                
                {config.design.logo_url ? (
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
                    <img 
                      src={config.design.logo_url} 
                      alt="Logo" 
                      className="w-16 h-16 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Logo uploaded</p>
                      <button 
                        onClick={() => updateDesign('logo_url', '')}
                        className="text-xs text-red-500 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => logoInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="w-full p-8 rounded-xl border-2 border-dashed border-white/20 hover:border-purple-500/50 transition-colors flex flex-col items-center gap-3"
                    data-testid="onboard-logo-upload"
                  >
                    {uploadingLogo ? (
                      <div className="spinner" />
                    ) : (
                      <>
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/20 to-red-500/20 flex items-center justify-center">
                          <Upload className="w-8 h-8 text-purple-500" />
                        </div>
                        <div className="text-center">
                          <p className="font-medium">Upload Logo</p>
                          <p className="text-xs text-zinc-500">This becomes your app icon</p>
                        </div>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Profile Photo Upload */}
              <div>
                <Label className="label-base mb-2 block">Profile Photo</Label>
                <input
                  type="file"
                  ref={profileInputRef}
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => handleImageUpload(e.target.files?.[0], 'profile')}
                  className="hidden"
                />
                
                {config.design.profile_photo_url ? (
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
                    <img 
                      src={config.design.profile_photo_url} 
                      alt="Profile" 
                      className="w-16 h-16 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Photo uploaded</p>
                      <button 
                        onClick={() => updateDesign('profile_photo_url', '')}
                        className="text-xs text-red-500 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => profileInputRef.current?.click()}
                    disabled={uploadingProfile}
                    className="w-full p-8 rounded-xl border-2 border-dashed border-white/20 hover:border-purple-500/50 transition-colors flex flex-col items-center gap-3"
                    data-testid="onboard-profile-upload"
                  >
                    {uploadingProfile ? (
                      <div className="spinner" />
                    ) : (
                      <>
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500/20 to-red-500/20 flex items-center justify-center">
                          <User className="w-8 h-8 text-purple-500" />
                        </div>
                        <div className="text-center">
                          <p className="font-medium">Upload Photo</p>
                          <p className="text-xs text-zinc-500">Show your face to customers</p>
                        </div>
                      </>
                    )}
                  </button>
                )}
              </div>

              <p className="text-xs text-zinc-600 text-center">
                You can skip this and add images later from Card Design
              </p>
            </div>
          </div>
        );

      case 'contact':
        return (
          <div className="max-w-md mx-auto animate-fade-in">
            <h2 className="text-2xl font-bold mb-2">Contact Details</h2>
            <p className="text-zinc-400 mb-6">How can customers reach you?</p>
            
            <div className="space-y-4">
              <div>
                <Label className="label-base">Email</Label>
                <Input
                  type="email"
                  value={config.contact.email}
                  onChange={(e) => updateContact('email', e.target.value)}
                  placeholder="your@email.com"
                  className="input-base"
                  data-testid="onboard-email-input"
                />
              </div>
              <div>
                <Label className="label-base">Website (optional)</Label>
                <Input
                  value={config.contact.website}
                  onChange={(e) => updateContact('website', e.target.value)}
                  placeholder="https://yourwebsite.com"
                  className="input-base"
                />
              </div>
              <div>
                <Label className="label-base">Facebook (optional)</Label>
                <Input
                  value={config.contact.facebook}
                  onChange={(e) => updateContact('facebook', e.target.value)}
                  placeholder="https://facebook.com/yourpage"
                  className="input-base"
                />
              </div>
              <div>
                <Label className="label-base">Instagram (optional)</Label>
                <Input
                  value={config.contact.instagram}
                  onChange={(e) => updateContact('instagram', e.target.value)}
                  placeholder="https://instagram.com/yourhandle"
                  className="input-base"
                />
              </div>
            </div>
          </div>
        );

      case 'message':
        return (
          <div className="max-w-lg mx-auto animate-fade-in">
            <h2 className="text-2xl font-bold mb-2">Your Message</h2>
            <p className="text-zinc-400 mb-6">This is what customers see when they tap "Why This App Exists"</p>
            
            <div className="space-y-4">
              <div>
                <Label className="label-base">Button Text</Label>
                <Input
                  value={config.purpose_button_text}
                  onChange={(e) => setConfig({...config, purpose_button_text: e.target.value})}
                  placeholder="Why This App Exists"
                  className="input-base"
                  data-testid="onboard-purpose-btn-input"
                />
              </div>
              <div>
                <Label className="label-base">Your Purpose Statement</Label>
                <Textarea
                  value={config.purpose_statement}
                  onChange={(e) => setConfig({...config, purpose_statement: e.target.value})}
                  className="input-base min-h-[200px]"
                  placeholder="Tell customers why you built this app for them..."
                  data-testid="onboard-purpose-text-input"
                />
                <p className="text-xs text-zinc-600 mt-2">
                  We've written a great default message. Feel free to personalize it!
                </p>
              </div>
            </div>
          </div>
        );

      case 'preview':
        return (
          <div className="max-w-md mx-auto animate-fade-in">
            <h2 className="text-2xl font-bold mb-2 text-center">Preview Your Card</h2>
            <p className="text-zinc-400 mb-6 text-center">Here's what your customers will see</p>
            
            {/* Mini Card Preview */}
            <div 
              className="rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
              style={{ backgroundColor: config.design.background_color }}
            >
              {/* Texture overlay */}
              <div className="relative p-6">
                {config.design.border_texture !== 'none' && (
                  <div 
                    className={`absolute inset-0 opacity-10 pointer-events-none
                      ${config.design.border_texture === 'carbon_fiber' ? 'texture-carbon' : ''}
                      ${config.design.border_texture === 'leather' ? 'texture-leather' : ''}
                      ${config.design.border_texture === 'brushed_metal' ? 'texture-metal' : ''}`}
                  />
                )}
                
                <div className="relative z-10">
                  {/* Header */}
                  <div className="flex items-center gap-4 mb-6">
                    {config.design.logo_url ? (
                      <img 
                        src={config.design.logo_url} 
                        alt="Logo" 
                        className="w-14 h-14 rounded-xl object-cover"
                      />
                    ) : config.design.profile_photo_url ? (
                      <img 
                        src={config.design.profile_photo_url} 
                        alt="Profile" 
                        className="w-14 h-14 rounded-full object-cover border-2"
                        style={{ borderColor: config.design.accent_color }}
                      />
                    ) : (
                      <div 
                        className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold"
                        style={{ backgroundColor: config.design.accent_color }}
                      >
                        {userInfo.name.charAt(0) || 'P'}
                      </div>
                    )}
                    <div>
                      <h3 
                        className="text-xl font-bold"
                        style={{ color: config.design.text_color }}
                      >
                        {userInfo.name || 'Your Name'}
                      </h3>
                      <p 
                        className="text-sm"
                        style={{ color: config.design.secondary_text_color }}
                      >
                        {userInfo.title}
                      </p>
                    </div>
                  </div>

                  {/* Purpose Button Preview */}
                  <button
                    className="w-full p-3 rounded-xl mb-4 text-left font-medium"
                    style={{ 
                      backgroundColor: `${config.design.accent_color}20`,
                      color: config.design.accent_color,
                      borderColor: `${config.design.accent_color}40`,
                      borderWidth: 1
                    }}
                  >
                    {config.purpose_button_text}
                  </button>

                  {/* Contact Buttons Preview */}
                  <div className="space-y-2">
                    {config.contact.phone && (
                      <div 
                        className="flex items-center gap-3 p-3 rounded-xl"
                        style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
                      >
                        <div 
                          className="w-10 h-10 rounded-full flex items-center justify-center"
                          style={{ backgroundColor: `${config.design.accent_color}20` }}
                        >
                          <Phone className="w-4 h-4" style={{ color: config.design.accent_color }} />
                        </div>
                        <div>
                          <p className="text-xs text-zinc-500">Call</p>
                          <p className="text-sm font-medium" style={{ color: config.design.text_color }}>
                            {config.contact.phone}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* CTA Button Preview */}
                  <button
                    className="w-full mt-6 py-3 rounded-full font-semibold"
                    style={{ 
                      background: `linear-gradient(135deg, ${config.design.accent_color}, ${config.design.secondary_accent || config.design.accent_color})`,
                      color: '#ffffff'
                    }}
                  >
                    Start Your Journey
                  </button>
                </div>
              </div>
            </div>

            <p className="text-center text-zinc-500 text-sm mt-6">
              You can always customize more from the dashboard
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen" style={{ background: '#050505' }}>
      {/* Progress Header */}
      <div className="sticky top-0 z-50 bg-zinc-900/95 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-4xl mx-auto px-4 py-4">
          {/* Step Indicators */}
          <div className="flex items-center justify-between mb-4">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === currentStep;
              const isComplete = index < currentStep;
              
              return (
                <div 
                  key={step.id}
                  className={`flex items-center ${index < STEPS.length - 1 ? 'flex-1' : ''}`}
                >
                  <div className={`
                    w-10 h-10 rounded-full flex items-center justify-center transition-all
                    ${isActive ? 'bg-gradient-to-br from-purple-500 to-red-500 text-white' : ''}
                    ${isComplete ? 'bg-green-500 text-white' : ''}
                    ${!isActive && !isComplete ? 'bg-zinc-800 text-zinc-500' : ''}
                  `}>
                    {isComplete ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                  </div>
                  {index < STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 ${isComplete ? 'bg-green-500' : 'bg-zinc-800'}`} />
                  )}
                </div>
              );
            })}
          </div>
          
          {/* Progress Bar */}
          <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
            <div 
              className="h-full rounded-full transition-all duration-500"
              style={{ 
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #8b5cf6, #ef4444)'
              }}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-12">
        {renderStep()}
      </div>

      {/* Navigation Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-zinc-900/95 backdrop-blur-xl border-t border-white/5">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Button
            onClick={handleBack}
            disabled={currentStep === 0}
            variant="ghost"
            className={currentStep === 0 ? 'invisible' : 'text-zinc-400 hover:text-white'}
            data-testid="onboard-back-btn"
          >
            <ChevronLeft className="w-5 h-5 mr-1" />
            Back
          </Button>

          <span className="text-sm text-zinc-500">
            Step {currentStep + 1} of {STEPS.length}
          </span>

          {currentStep === STEPS.length - 1 ? (
            <Button
              onClick={handleFinish}
              disabled={saving}
              className="bg-gradient-to-r from-purple-500 to-red-500 hover:from-purple-600 hover:to-red-600 text-white px-8"
              data-testid="onboard-finish-btn"
            >
              {saving ? <div className="spinner" /> : (
                <>
                  Launch My Card
                  <Sparkles className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              className="bg-gradient-to-r from-purple-500 to-red-500 hover:from-purple-600 hover:to-red-600 text-white px-8"
              data-testid="onboard-next-btn"
            >
              Continue
              <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
