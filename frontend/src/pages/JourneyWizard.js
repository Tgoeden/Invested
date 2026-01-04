import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { ChevronLeft, ChevronRight, Check, Upload, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Label } from '../components/ui/label';
import { Progress } from '../components/ui/progress';
import { toast } from 'sonner';

export default function JourneyWizard() {
  const { salespersonId, customerId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [journeyConfig, setJourneyConfig] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [currentStage, setCurrentStage] = useState(0);
  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, [salespersonId, customerId]);

  const loadData = async () => {
    try {
      // Load card config for journey stages
      const cardData = await api.getCardConfig(salespersonId);
      if (cardData.suspended) {
        navigate(`/suspended/${salespersonId}`);
        return;
      }
      setJourneyConfig(cardData.journey_config);

      // Load customer if exists
      if (customerId) {
        const customerData = await api.getCustomer(customerId);
        setCustomer(customerData);
        setCurrentStage(customerData.journey_stage || 0);
        setAnswers(customerData.journey_answers || {});
      }
    } catch (error) {
      toast.error('Failed to load journey');
      navigate(`/card/${salespersonId}`);
    } finally {
      setLoading(false);
    }
  };

  const saveProgress = async (newStage, newAnswers) => {
    if (!customerId) return;
    
    setSaving(true);
    try {
      await api.updateCustomerJourney(customerId, newStage, newAnswers);
    } catch (error) {
      console.error('Failed to save progress:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleAnswer = (questionId, value) => {
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);
  };

  const handleNext = async () => {
    const stages = journeyConfig?.stages || [];
    
    if (currentStage < stages.length - 1) {
      const newStage = currentStage + 1;
      setCurrentStage(newStage);
      await saveProgress(newStage, answers);
    } else {
      // Journey complete
      await saveProgress(currentStage, answers);
      toast.success('Journey complete! Your salesperson has been notified.');
      navigate(`/card/${salespersonId}`);
    }
  };

  const handleBack = () => {
    if (currentStage > 0) {
      setCurrentStage(currentStage - 1);
    } else {
      navigate(`/card/${salespersonId}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#050505' }}>
        <div className="spinner" />
      </div>
    );
  }

  const stages = journeyConfig?.stages || [];
  const currentStageData = stages[currentStage];
  const progress = ((currentStage + 1) / stages.length) * 100;

  return (
    <div className="min-h-screen" style={{ background: '#050505' }}>
      <div className="max-w-md mx-auto p-4 min-h-screen flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between py-4 mb-4">
          <button
            onClick={handleBack}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
            data-testid="journey-back-btn"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-center">
            <h2 className="font-bold text-lg">{journeyConfig?.name || 'Your Journey'}</h2>
            <p className="text-sm text-zinc-500">Stage {currentStage + 1} of {stages.length}</p>
          </div>
          <div className="w-9" /> {/* Spacer */}
        </div>

        {/* Progress Bar - RPM Style */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-zinc-500 uppercase tracking-wider">Progress</span>
            <span className="text-sm font-bold" style={{ color: '#3b82f6' }}>
              {Math.round(progress)}%
            </span>
          </div>
          <div className="relative h-3 bg-zinc-800 rounded-full overflow-hidden">
            <div 
              className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
              style={{ 
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #3b82f6, #60a5fa)'
              }}
            />
            {/* RPM markers */}
            <div className="absolute inset-0 flex justify-between px-1">
              {stages.map((_, i) => (
                <div 
                  key={i}
                  className={`w-0.5 h-full ${i <= currentStage ? 'bg-white/20' : 'bg-zinc-700'}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Stage Content */}
        <div className="flex-1">
          {currentStageData && (
            <div className="animate-fade-in">
              <h3 className="text-2xl font-bold mb-6">{currentStageData.name}</h3>
              
              <div className="space-y-6">
                {currentStageData.questions?.map((question) => (
                  <div key={question.id} className="card">
                    <label className="block mb-3 font-medium">
                      {question.question}
                      {question.required && <span className="text-red-500 ml-1">*</span>}
                    </label>

                    {question.type === 'text' && (
                      <Input
                        value={answers[question.id] || ''}
                        onChange={(e) => handleAnswer(question.id, e.target.value)}
                        placeholder="Type your answer..."
                        className="input-base"
                        data-testid={`question-input-${question.id}`}
                      />
                    )}

                    {question.type === 'number' && (
                      <Input
                        type="number"
                        value={answers[question.id] || ''}
                        onChange={(e) => handleAnswer(question.id, e.target.value)}
                        placeholder="Enter a number..."
                        className="input-base"
                        data-testid={`question-input-${question.id}`}
                      />
                    )}

                    {question.type === 'select' && question.options && (
                      <RadioGroup
                        value={answers[question.id] || ''}
                        onValueChange={(value) => handleAnswer(question.id, value)}
                        className="space-y-2"
                      >
                        {question.options.map((option) => (
                          <div 
                            key={option}
                            className={`flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer
                              ${answers[question.id] === option 
                                ? 'border-blue-500 bg-blue-500/10' 
                                : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
                          >
                            <RadioGroupItem value={option} id={`${question.id}-${option}`} />
                            <Label 
                              htmlFor={`${question.id}-${option}`} 
                              className="flex-1 cursor-pointer"
                            >
                              {option}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    )}

                    {question.type === 'file' && (
                      <div className="border-2 border-dashed border-white/10 rounded-xl p-6 text-center hover:border-white/20 transition-colors cursor-pointer">
                        <Upload className="w-8 h-8 mx-auto mb-2 text-zinc-500" />
                        <p className="text-sm text-zinc-500">
                          {answers[question.id] ? 'File uploaded' : 'Click to upload or drag and drop'}
                        </p>
                        <input
                          type="file"
                          onChange={(e) => handleAnswer(question.id, e.target.files?.[0]?.name || '')}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          data-testid={`question-file-${question.id}`}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="py-6 mt-auto">
          <Button
            onClick={handleNext}
            disabled={saving}
            className="btn-primary w-full text-lg"
            data-testid="journey-next-btn"
          >
            {saving ? (
              <div className="spinner" />
            ) : currentStage === stages.length - 1 ? (
              <>
                Complete Journey
                <Check className="w-5 h-5 ml-2" />
              </>
            ) : (
              <>
                Continue
                <ChevronRight className="w-5 h-5 ml-2" />
              </>
            )}
          </Button>

          <p className="text-center text-xs text-zinc-600 mt-4">
            Your progress is saved automatically
          </p>
        </div>
      </div>
    </div>
  );
}
