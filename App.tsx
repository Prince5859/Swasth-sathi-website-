import React, { useState, useEffect } from 'react';
import { CATEGORIES, getIcon } from './constants';
import { HealthCategory, UserDetails } from './types';
import { generateHealthTips } from './services/geminiService';
import Disclaimer from './components/Disclaimer';
import ResultCard from './components/ResultCard';
import CustomProblemInput from './components/CustomProblem/CustomProblemInput';
import { HeartPulse, Loader2, Sparkles, ArrowLeft, Download, User, Calendar, AlertCircle } from 'lucide-react';

const App: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3>(1); // 1: Selection, 2: Loading, 3: Result
  const [selectedCategory, setSelectedCategory] = useState<HealthCategory | null>(null);
  const [userDetails, setUserDetails] = useState<UserDetails>({ age: '', gender: '' });
  const [customProblem, setCustomProblem] = useState<string>('');
  const [aiResult, setAiResult] = useState<string>('');
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  
  // Error state for custom validation
  const [errors, setErrors] = useState<{ age?: string; gender?: string; customProblem?: string }>({});

  useEffect(() => {
    // Listen for the PWA install prompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setInstallPrompt(e);
      console.log("PWA Install Prompt Ready!");
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.then((choiceResult: any) => {
      if (choiceResult.outcome === 'accepted') {
        console.log('User accepted the install prompt');
        setInstallPrompt(null);
      } else {
        console.log('User dismissed the install prompt');
      }
    });
  };

  const handleCategorySelect = (id: HealthCategory) => {
    setSelectedCategory(id);
    window.scrollTo(0, 0); // Scroll to top for new view feel
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setCustomProblem('');
    setUserDetails({ age: '', gender: '' }); // Clear details when going back too, to ensure fresh state
    setErrors({}); // Clear errors
  };

  // Custom Validation Logic
  const validateForm = () => {
    const newErrors: { age?: string; gender?: string; customProblem?: string } = {};
    let isValid = true;

    // Check Custom Problem Input
    if (selectedCategory === HealthCategory.CUSTOM && !customProblem.trim()) {
        newErrors.customProblem = "अरे! आपने समस्या तो लिखी ही नहीं! 😅";
        isValid = false;
    }

    // Check Age
    if (!userDetails.age) {
        newErrors.age = "उम्र लिखना भूल गए? 🤔";
        isValid = false;
    } else {
        const ageNum = parseInt(userDetails.age, 10);
        if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
            newErrors.age = "सही उम्र (1-120) लिखें!";
            isValid = false;
        }
    }

    // Check Gender
    if (!userDetails.gender) {
        newErrors.gender = "कृपया लिंग (Gender) चुनें 👇";
        isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Run custom validation
    if (!validateForm()) {
        return;
    }

    if (!selectedCategory) return;

    setStep(2);
    const categoryLabel = CATEGORIES.find(c => c.id === selectedCategory)?.label || '';
    
    try {
      // API Key is now handled internally in the service via process.env.API_KEY
      const result = await generateHealthTips(
          selectedCategory, 
          categoryLabel, 
          userDetails,
          customProblem
      );
      setAiResult(result);
      setStep(3);
      window.scrollTo(0, 0);
    } catch (error) {
      setAiResult("क्षमा करें, कुछ गलती हो गई। कृपया पुनः प्रयास करें।");
      setStep(3);
    }
  };

  const handleReset = () => {
    setStep(1);
    setSelectedCategory(null);
    setAiResult('');
    setCustomProblem('');
    setUserDetails({ age: '', gender: '' }); // Clear details on reset
    setErrors({});
  };

  // Helper to update state and clear error for that field
  const updateAge = (val: string) => {
      setUserDetails({...userDetails, age: val});
      if (errors.age) setErrors({...errors, age: undefined});
  };

  const updateGender = (val: any) => {
      setUserDetails({...userDetails, gender: val});
      if (errors.gender) setErrors({...errors, gender: undefined});
  };

  const updateCustomProblem = (val: string) => {
      setCustomProblem(val);
      if (errors.customProblem) setErrors({...errors, customProblem: undefined});
  };

  // Get selected category details for the form view
  const activeCategoryInfo = selectedCategory ? CATEGORIES.find(c => c.id === selectedCategory) : null;

  return (
    <div className="min-h-screen pb-12 font-sans bg-gradient-to-b from-green-50 to-teal-50">
      {/* Header */}
      <header className="bg-teal-700 text-white py-4 shadow-lg sticky top-0 z-50">
        <div className="container mx-auto px-4 flex items-center justify-center min-h-[48px] relative">
          <div className="flex items-center gap-3">
            <HeartPulse className="w-8 h-8 text-green-300" />
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-wide">स्वास्थ्य साथी</h1>
              <p className="text-xs md:text-sm text-green-100 opacity-90">आपका पर्सनल AI हेल्थ एक्सपर्ट</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 mt-8 max-w-4xl">
        
        {/* Step 1: Category Selection Grid */}
        {step === 1 && !selectedCategory && (
          <div className="space-y-8 animate-fade-in">
            {/* Intro Text */}
            <div className="text-center space-y-2">
              <h2 className="text-xl md:text-2xl font-bold text-teal-900">
                आज आप किस बारे में जानना चाहते हैं?
              </h2>
              <p className="text-gray-600">
                नीचे दिए गए विकल्पों में से अपनी समस्या चुनें
              </p>
            </div>

            {/* Category Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {/* Main Categories */}
              {CATEGORIES.map((cat) => {
                const isCustom = cat.id === HealthCategory.CUSTOM;
                return (
                  <button
                    key={cat.id}
                    onClick={() => handleCategorySelect(cat.id)}
                    className={`
                      p-4 rounded-xl border-2 transition-all duration-200 flex flex-col items-center text-center gap-3 hover:shadow-lg
                      bg-white border-white hover:border-teal-200 text-gray-800
                      ${isCustom ? 'col-span-2 md:col-span-1' : ''}
                    `}
                  >
                    <div className="p-3 rounded-full bg-green-100 text-teal-700">
                      {getIcon(cat.icon)}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm md:text-base text-gray-800">
                        {cat.label}
                      </h3>
                      <p className="text-xs mt-1 line-clamp-2 text-gray-500">
                        {cat.description}
                      </p>
                    </div>
                  </button>
                );
              })}

              {/* Install App Button - Added as a Card within the Grid */}
              {installPrompt && (
                <button
                  onClick={handleInstallClick}
                  className="p-4 rounded-xl border-2 transition-all duration-200 flex flex-col items-center text-center gap-3 hover:shadow-lg bg-teal-800 border-teal-800 hover:border-teal-600 text-white animate-fade-in"
                >
                  <div className="p-3 rounded-full bg-white/20 text-green-100">
                    <Download className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm md:text-base">ऐप डाउनलोड करें</h3>
                    <p className="text-xs mt-1 text-green-200">
                      इंस्टॉल करें और ऑफलाइन चलाएं
                    </p>
                  </div>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Step 1.5: User Input Form */}
        {step === 1 && selectedCategory && (
          <div className="animate-slide-up">
            <button 
              onClick={handleBackToCategories}
              className="flex items-center text-teal-600 font-medium hover:text-teal-700 transition-colors mb-4"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              वापस जाएं (Change Category)
            </button>

            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border border-teal-50">
              <div className="flex items-center gap-4 border-b border-gray-100 pb-6 mb-6">
                 <div className="p-3 rounded-full bg-teal-50 text-teal-600 shadow-sm">
                    {activeCategoryInfo && getIcon(activeCategoryInfo.icon, "w-8 h-8")}
                 </div>
                 <div>
                    <h3 className="font-bold text-2xl text-teal-900 leading-tight">
                      {activeCategoryInfo?.label}
                    </h3>
                    <p className="text-sm text-gray-500">
                      नीचे दी गई जानकारी भरें
                    </p>
                 </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6" autoComplete="off" noValidate>
                {selectedCategory === HealthCategory.CUSTOM && (
                  <CustomProblemInput 
                    value={customProblem}
                    onChange={updateCustomProblem}
                    error={errors.customProblem}
                  />
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 ml-1">आपकी उम्र (Age) <span className="text-red-500">*</span></label>
                    <div className="relative group">
                      <div className={`absolute top-1/2 -translate-y-1/2 left-4 group-focus-within:text-teal-700 transition-colors pointer-events-none ${errors.age ? 'text-rose-500' : 'text-teal-500'}`}>
                        <Calendar className="w-5 h-5" />
                      </div>
                      <input 
                        type="number" 
                        placeholder="जैसे: 25" 
                        min="1"
                        max="120"
                        className={`w-full pl-12 pr-4 py-3 bg-white border-2 rounded-xl focus:ring-0 outline-none text-gray-800 placeholder-gray-400 shadow-sm transition-all text-base
                        ${errors.age ? 'border-rose-500 focus:border-rose-600' : 'border-gray-100 focus:border-teal-500'}`}
                        value={userDetails.age}
                        onChange={(e) => updateAge(e.target.value)}
                        autoComplete="off"
                      />
                      {errors.age && (
                         <div className="absolute -bottom-3 left-6 z-10 animate-bounce">
                           <div className="bg-rose-500 text-white text-xs font-bold px-3 py-1 rounded-lg shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] border border-black transform -rotate-1 relative">
                             {errors.age}
                             <div className="absolute -top-1.5 left-2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[6px] border-b-black"></div>
                             <div className="absolute -top-[5px] left-2 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[5px] border-b-rose-500 z-10"></div>
                           </div>
                         </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 ml-1">लिंग (Gender) <span className="text-red-500">*</span></label>
                    <div className="relative group">
                      <div className={`absolute top-1/2 -translate-y-1/2 left-4 group-focus-within:text-teal-700 transition-colors pointer-events-none ${errors.gender ? 'text-rose-500' : 'text-teal-500'}`}>
                        <User className="w-5 h-5" />
                      </div>
                      <select 
                        className={`w-full pl-12 pr-4 py-3 bg-white border-2 rounded-xl focus:ring-0 outline-none text-gray-800 shadow-sm transition-all appearance-none text-base
                        ${errors.gender ? 'border-rose-500 focus:border-rose-600' : 'border-gray-100 focus:border-teal-500'}`}
                        value={userDetails.gender}
                        onChange={(e) => updateGender(e.target.value)}
                        autoComplete="off"
                      >
                        <option value="">चुनें...</option>
                        <option value="male">पुरुष (Male)</option>
                        <option value="female">महिला (Female)</option>
                        <option value="other">अन्य (Other)</option>
                      </select>
                      <div className="absolute top-1/2 -translate-y-1/2 right-4 text-gray-400 pointer-events-none">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                      </div>
                      {errors.gender && (
                         <div className="absolute -bottom-3 left-6 z-10 animate-bounce">
                           <div className="bg-rose-500 text-white text-xs font-bold px-3 py-1 rounded-lg shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] border border-black transform rotate-1 relative">
                             {errors.gender}
                             <div className="absolute -top-1.5 left-2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[6px] border-b-black"></div>
                             <div className="absolute -top-[5px] left-2 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[5px] border-b-rose-500 z-10"></div>
                           </div>
                         </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <button 
                  type="submit" 
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-xl transition-all mt-6 flex justify-center items-center gap-2 text-lg transform active:scale-[0.98]"
                >
                  <Sparkles className="w-6 h-6 animate-pulse" />
                  टिप्स प्राप्त करें
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Loading Step */}
        {step === 2 && (
          <div className="flex flex-col items-center justify-center min-h-[40vh] text-center space-y-4">
            <Loader2 className="w-12 h-12 text-teal-600 animate-spin" />
            <h3 className="text-xl font-semibold text-gray-700">
              कृपया प्रतीक्षा करें...
            </h3>
            <p className="text-gray-500 max-w-xs">
              AI आपके लिए बेहतरीन घरेलू और आयुर्वेदिक उपाय ढूंढ रहा है।
            </p>
          </div>
        )}

        {/* Result Step */}
        {step === 3 && (
          <ResultCard content={aiResult} onBack={handleReset} />
        )}

        {/* Footer / Disclaimer */}
        <Disclaimer />
        
        <footer className="text-center text-gray-400 text-xs mt-12 pb-4 flex flex-col items-center gap-1">
          <span>&copy; {new Date().getFullYear()} Swasthya Saathi AI Tool. Made for India with ❤️</span>
          <span className="text-[10px] opacity-70">
            Disclaimer: The information provided is for educational purposes only.
          </span>
        </footer>

      </main>
    </div>
  );
};

export default App;