import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Palette, Type, Image, Plus, Trash2, Save, Eye, GripVertical, Upload, X } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Slider } from '../../components/ui/slider';
import { toast } from 'sonner';

const TEXTURES = [
  { id: 'carbon_fiber', name: 'Carbon Fiber' },
  { id: 'leather', name: 'Leather' },
  { id: 'brushed_metal', name: 'Brushed Metal' },
  { id: 'none', name: 'None' }
];

const FONTS = [
  { id: 'Chivo', name: 'Chivo' },
  { id: 'Manrope', name: 'Manrope' },
  { id: 'Inter', name: 'Inter' },
  { id: 'Roboto', name: 'Roboto' },
  { id: 'Montserrat', name: 'Montserrat' }
];

const ACCENT_PRESETS = [
  { name: 'Sport Blue', color: '#3b82f6' },
  { name: 'Racing Red', color: '#ef4444' },
  { name: 'Luxury Gold', color: '#d4af37' },
  { name: 'Electric Green', color: '#10b981' },
  { name: 'Midnight Purple', color: '#8b5cf6' },
  { name: 'Chrome Silver', color: '#94a3b8' }
];

export default function CardEditor() {
  const { user, refreshUser } = useAuth();
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingProfile, setUploadingProfile] = useState(false);
  const logoInputRef = useRef(null);
  const profileInputRef = useRef(null);

  useEffect(() => {
    if (user?.card_config) {
      setConfig(user.card_config);
      setLoading(false);
    } else {
      refreshUser().then(() => setLoading(false));
    }
  }, [user]);

  useEffect(() => {
    if (user?.card_config && !config) {
      setConfig(user.card_config);
    }
  }, [user?.card_config]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateCardConfig(config);
      toast.success('Card design saved!');
    } catch (error) {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (file, imageType) => {
    if (!file) return;
    
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Use JPEG, PNG, WebP, or GIF');
      return;
    }
    
    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large. Maximum size is 5MB');
      return;
    }
    
    const setUploading = imageType === 'logo' ? setUploadingLogo : setUploadingProfile;
    setUploading(true);
    
    try {
      const result = await api.uploadImage(file, imageType);
      updateDesign(imageType === 'logo' ? 'logo_url' : 'profile_photo_url', result.url);
      await refreshUser();
      toast.success(`${imageType === 'logo' ? 'Logo' : 'Profile photo'} uploaded!`);
    } catch (error) {
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteImage = async (imageType) => {
    const setUploading = imageType === 'logo' ? setUploadingLogo : setUploadingProfile;
    setUploading(true);
    
    try {
      await api.deleteImage(imageType);
      updateDesign(imageType === 'logo' ? 'logo_url' : 'profile_photo_url', '');
      await refreshUser();
      toast.success('Image removed');
    } catch (error) {
      toast.error('Failed to remove image');
    } finally {
      setUploading(false);
    }
  };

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

  const addCustomButton = () => {
    setConfig(prev => ({
      ...prev,
      custom_buttons: [
        ...(prev.custom_buttons || []),
        { id: Date.now().toString(), label: 'New Button', action_type: 'link', action_value: '', icon: 'link' }
      ]
    }));
  };

  const updateCustomButton = (id, field, value) => {
    setConfig(prev => ({
      ...prev,
      custom_buttons: prev.custom_buttons.map(btn =>
        btn.id === id ? { ...btn, [field]: value } : btn
      )
    }));
  };

  const removeCustomButton = (id) => {
    setConfig(prev => ({
      ...prev,
      custom_buttons: prev.custom_buttons.filter(btn => btn.id !== id)
    }));
  };

  const handlePreview = () => {
    window.open(`/card/${user?.id}`, '_blank');
  };

  if (loading || !config) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner" />
      </div>
    );
  }

  const design = config.design || {};
  const contact = config.contact || {};

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Card Design</h1>
          <p className="text-zinc-500 mt-1">Customize your digital business card</p>
        </div>
        <div className="flex gap-3">
          <Button
            onClick={handlePreview}
            variant="outline"
            className="bg-white/5 border-white/10 hover:bg-white/10"
          >
            <Eye className="w-4 h-4 mr-2" />
            Preview
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary"
            data-testid="save-card-btn"
          >
            {saving ? <div className="spinner" /> : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="design" className="space-y-6">
        <TabsList className="bg-zinc-900 rounded-xl p-1">
          <TabsTrigger value="design" className="rounded-lg data-[state=active]:bg-zinc-800">
            <Palette className="w-4 h-4 mr-2" />
            Design
          </TabsTrigger>
          <TabsTrigger value="contact" className="rounded-lg data-[state=active]:bg-zinc-800">
            <Type className="w-4 h-4 mr-2" />
            Contact
          </TabsTrigger>
          <TabsTrigger value="content" className="rounded-lg data-[state=active]:bg-zinc-800">
            <Image className="w-4 h-4 mr-2" />
            Content
          </TabsTrigger>
        </TabsList>

        {/* Design Tab */}
        <TabsContent value="design" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Colors */}
            <div className="card">
              <h3 className="font-bold mb-4">Colors</h3>
              <div className="space-y-4">
                <div>
                  <Label className="label-base">Background Color</Label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={design.background_color || '#0f0f10'}
                      onChange={(e) => updateDesign('background_color', e.target.value)}
                      className="w-12 h-10 rounded cursor-pointer bg-transparent"
                    />
                    <Input
                      value={design.background_color || '#0f0f10'}
                      onChange={(e) => updateDesign('background_color', e.target.value)}
                      className="input-base"
                      data-testid="bg-color-input"
                    />
                  </div>
                </div>
                <div>
                  <Label className="label-base">Accent Color</Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {ACCENT_PRESETS.map((preset) => (
                      <button
                        key={preset.color}
                        onClick={() => updateDesign('accent_color', preset.color)}
                        className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110
                          ${design.accent_color === preset.color ? 'border-white' : 'border-transparent'}`}
                        style={{ backgroundColor: preset.color }}
                        title={preset.name}
                      />
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={design.accent_color || '#3b82f6'}
                      onChange={(e) => updateDesign('accent_color', e.target.value)}
                      className="w-12 h-10 rounded cursor-pointer bg-transparent"
                    />
                    <Input
                      value={design.accent_color || '#3b82f6'}
                      onChange={(e) => updateDesign('accent_color', e.target.value)}
                      className="input-base"
                      data-testid="accent-color-input"
                    />
                  </div>
                </div>
                <div>
                  <Label className="label-base">Text Color</Label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={design.text_color || '#ffffff'}
                      onChange={(e) => updateDesign('text_color', e.target.value)}
                      className="w-12 h-10 rounded cursor-pointer bg-transparent"
                    />
                    <Input
                      value={design.text_color || '#ffffff'}
                      onChange={(e) => updateDesign('text_color', e.target.value)}
                      className="input-base"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Texture & Border */}
            <div className="card">
              <h3 className="font-bold mb-4">Texture & Border</h3>
              <div className="space-y-4">
                <div>
                  <Label className="label-base">Background Texture</Label>
                  <Select
                    value={design.border_texture || 'carbon_fiber'}
                    onValueChange={(v) => updateDesign('border_texture', v)}
                  >
                    <SelectTrigger className="input-base" data-testid="texture-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TEXTURES.map((t) => (
                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="label-base">Border Radius: {design.border_radius || 16}px</Label>
                  <Slider
                    value={[design.border_radius || 16]}
                    onValueChange={([v]) => updateDesign('border_radius', v)}
                    max={32}
                    step={2}
                    className="mt-2"
                  />
                </div>
              </div>
            </div>

            {/* Typography */}
            <div className="card">
              <h3 className="font-bold mb-4">Typography</h3>
              <div className="space-y-4">
                <div>
                  <Label className="label-base">Header Font</Label>
                  <Select
                    value={design.header_font || 'Chivo'}
                    onValueChange={(v) => updateDesign('header_font', v)}
                  >
                    <SelectTrigger className="input-base">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FONTS.map((f) => (
                        <SelectItem key={f.id} value={f.id} style={{ fontFamily: f.id }}>
                          {f.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="label-base">Body Font</Label>
                  <Select
                    value={design.body_font || 'Manrope'}
                    onValueChange={(v) => updateDesign('body_font', v)}
                  >
                    <SelectTrigger className="input-base">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FONTS.map((f) => (
                        <SelectItem key={f.id} value={f.id} style={{ fontFamily: f.id }}>
                          {f.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Images */}
            <div className="card">
              <h3 className="font-bold mb-4">Images</h3>
              <div className="space-y-6">
                {/* Logo Upload */}
                <div>
                  <Label className="label-base">Logo / App Icon</Label>
                  <input
                    type="file"
                    ref={logoInputRef}
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], 'logo')}
                    className="hidden"
                    data-testid="logo-file-input"
                  />
                  
                  {design.logo_url ? (
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
                      <img 
                        src={design.logo_url} 
                        alt="Logo" 
                        className="w-16 h-16 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <p className="text-sm text-zinc-400">Logo uploaded</p>
                        <p className="text-xs text-zinc-600 truncate max-w-[200px]">
                          {design.logo_url.split('/').pop()}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleDeleteImage('logo')}
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:bg-red-500/10"
                        disabled={uploadingLogo}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <button
                      onClick={() => logoInputRef.current?.click()}
                      disabled={uploadingLogo}
                      className="w-full p-6 rounded-xl border-2 border-dashed border-white/10 hover:border-white/20 transition-colors flex flex-col items-center gap-2"
                      data-testid="logo-upload-btn"
                    >
                      {uploadingLogo ? (
                        <div className="spinner" />
                      ) : (
                        <>
                          <Upload className="w-8 h-8 text-zinc-500" />
                          <span className="text-sm text-zinc-400">Click to upload logo</span>
                          <span className="text-xs text-zinc-600">JPEG, PNG, WebP, GIF (max 5MB)</span>
                        </>
                      )}
                    </button>
                  )}
                  <p className="text-xs text-zinc-600 mt-2">This will be the app icon when customers install Pace Path</p>
                </div>

                {/* Profile Photo Upload */}
                <div>
                  <Label className="label-base">Profile Photo</Label>
                  <input
                    type="file"
                    ref={profileInputRef}
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], 'profile')}
                    className="hidden"
                    data-testid="profile-file-input"
                  />
                  
                  {design.profile_photo_url ? (
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
                      <img 
                        src={design.profile_photo_url} 
                        alt="Profile" 
                        className="w-16 h-16 rounded-full object-cover"
                      />
                      <div className="flex-1">
                        <p className="text-sm text-zinc-400">Photo uploaded</p>
                        <p className="text-xs text-zinc-600 truncate max-w-[200px]">
                          {design.profile_photo_url.split('/').pop()}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleDeleteImage('profile')}
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:bg-red-500/10"
                        disabled={uploadingProfile}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <button
                      onClick={() => profileInputRef.current?.click()}
                      disabled={uploadingProfile}
                      className="w-full p-6 rounded-xl border-2 border-dashed border-white/10 hover:border-white/20 transition-colors flex flex-col items-center gap-2"
                      data-testid="profile-upload-btn"
                    >
                      {uploadingProfile ? (
                        <div className="spinner" />
                      ) : (
                        <>
                          <Upload className="w-8 h-8 text-zinc-500" />
                          <span className="text-sm text-zinc-400">Click to upload profile photo</span>
                          <span className="text-xs text-zinc-600">JPEG, PNG, WebP, GIF (max 5MB)</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Contact Tab */}
        <TabsContent value="contact" className="space-y-6">
          <div className="card">
            <h3 className="font-bold mb-4">Contact Information</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="label-base">Phone *</Label>
                <Input
                  value={contact.phone || ''}
                  onChange={(e) => updateContact('phone', e.target.value)}
                  placeholder="(555) 123-4567"
                  className="input-base"
                  data-testid="contact-phone-input"
                />
              </div>
              <div>
                <Label className="label-base">Secondary Phone</Label>
                <Input
                  value={contact.phone2 || ''}
                  onChange={(e) => updateContact('phone2', e.target.value)}
                  placeholder="(555) 123-4567"
                  className="input-base"
                />
              </div>
              <div>
                <Label className="label-base">Email</Label>
                <Input
                  value={contact.email || ''}
                  onChange={(e) => updateContact('email', e.target.value)}
                  placeholder="your@email.com"
                  className="input-base"
                  data-testid="contact-email-input"
                />
              </div>
              <div>
                <Label className="label-base">Website</Label>
                <Input
                  value={contact.website || ''}
                  onChange={(e) => updateContact('website', e.target.value)}
                  placeholder="https://..."
                  className="input-base"
                />
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="font-bold mb-4">Social Links</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="label-base">Facebook</Label>
                <Input
                  value={contact.facebook || ''}
                  onChange={(e) => updateContact('facebook', e.target.value)}
                  placeholder="https://facebook.com/..."
                  className="input-base"
                />
              </div>
              <div>
                <Label className="label-base">Instagram</Label>
                <Input
                  value={contact.instagram || ''}
                  onChange={(e) => updateContact('instagram', e.target.value)}
                  placeholder="https://instagram.com/..."
                  className="input-base"
                />
              </div>
              <div>
                <Label className="label-base">LinkedIn</Label>
                <Input
                  value={contact.linkedin || ''}
                  onChange={(e) => updateContact('linkedin', e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="input-base"
                />
              </div>
              <div>
                <Label className="label-base">Twitter / X</Label>
                <Input
                  value={contact.twitter || ''}
                  onChange={(e) => updateContact('twitter', e.target.value)}
                  placeholder="https://x.com/..."
                  className="input-base"
                />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Content Tab */}
        <TabsContent value="content" className="space-y-6">
          <div className="card">
            <h3 className="font-bold mb-4">Purpose Statement</h3>
            <div className="space-y-4">
              <div>
                <Label className="label-base">Button Text</Label>
                <Input
                  value={config.purpose_button_text || 'Why This App Exists'}
                  onChange={(e) => setConfig({...config, purpose_button_text: e.target.value})}
                  className="input-base"
                  data-testid="purpose-btn-text-input"
                />
              </div>
              <div>
                <Label className="label-base">Statement</Label>
                <Textarea
                  value={config.purpose_statement || ''}
                  onChange={(e) => setConfig({...config, purpose_statement: e.target.value})}
                  className="input-base min-h-[200px]"
                  placeholder="Your purpose statement..."
                  data-testid="purpose-statement-input"
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold">Custom Buttons</h3>
              <Button
                onClick={addCustomButton}
                variant="outline"
                size="sm"
                className="bg-white/5 border-white/10"
                data-testid="add-custom-btn"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Button
              </Button>
            </div>
            <div className="space-y-4">
              {(config.custom_buttons || []).map((btn) => (
                <div key={btn.id} className="p-4 rounded-lg bg-white/5 space-y-3">
                  <div className="flex items-center gap-2">
                    <GripVertical className="w-4 h-4 text-zinc-500" />
                    <Input
                      value={btn.label}
                      onChange={(e) => updateCustomButton(btn.id, 'label', e.target.value)}
                      placeholder="Button label"
                      className="input-base flex-1"
                    />
                    <Button
                      onClick={() => removeCustomButton(btn.id)}
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Select
                      value={btn.action_type}
                      onValueChange={(v) => updateCustomButton(btn.id, 'action_type', v)}
                    >
                      <SelectTrigger className="input-base">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="call">Call</SelectItem>
                        <SelectItem value="text">Text</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="link">Link</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      value={btn.action_value}
                      onChange={(e) => updateCustomButton(btn.id, 'action_value', e.target.value)}
                      placeholder={btn.action_type === 'link' ? 'https://...' : 'Value'}
                      className="input-base"
                    />
                  </div>
                </div>
              ))}
              {(!config.custom_buttons || config.custom_buttons.length === 0) && (
                <p className="text-center text-zinc-500 py-4">No custom buttons yet</p>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
