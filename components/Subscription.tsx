
import React, { useState } from 'react';
import { Grade, Language } from '../types';
import confetti from 'canvas-confetti';

interface SubscriptionProps {
  onSubscribe: (details: { name: string; email: string; plan: string; grade: Grade; language: Language }) => void;
  currentGrade: Grade;
}

const Subscription: React.FC<SubscriptionProps> = ({ onSubscribe, currentGrade }) => {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [formData, setFormData] = useState({
    childName: '',
    parentEmail: '',
    language: Language.KYRGYZ,
    grade: currentGrade
  });

  const plans = [
    {
      id: 'starter',
      name: 'Starter Explorer',
      price: '7',
      description: 'Perfect for maintaining weekend heritage vibes.',
      features: ['2 AI Tutor sessions / week', 'Standard progress reports', 'Russian & Kyrgyz modules'],
      color: 'border-blue-100 bg-blue-50/30'
    },
    {
      id: 'hero',
      name: 'Heritage Hero',
      price: '14',
      description: 'Our most popular choice for dedicated learners.',
      features: ['Daily AI Tutor sessions', 'Advanced Parent Insights', 'Early access to Games', 'Custom Voice cloning'],
      popular: true,
      color: 'border-orange-200 bg-orange-50/30'
    },
    {
      id: 'king',
      name: 'Bilingual King',
      price: '20',
      description: 'Total immersion for the fastest results.',
      features: ['Unlimited AI Tutoring', '1-on-1 Human Check-ins', 'Priority Support', 'Family account (up to 3 kids)'],
      color: 'border-purple-100 bg-purple-50/30'
    },
  ];

  const handlePlanSelect = (planId: string) => {
    setSelectedPlan(planId);
    setIsRegistering(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    
    // Simulate API call to create account
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    confetti({
      particleCount: 200,
      spread: 90,
      origin: { y: 0.6 },
      colors: ['#f97316', '#fbbf24', '#0f172a']
    });

    onSubscribe({
      name: formData.childName,
      email: formData.parentEmail,
      plan: selectedPlan || 'starter',
      grade: formData.grade,
      language: formData.language
    });
    
    setIsProcessing(false);
  };

  if (isRegistering) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 animate-in fade-in zoom-in duration-500">
        <button 
          onClick={() => setIsRegistering(false)}
          className="mb-8 text-slate-400 hover:text-orange-500 font-black text-xs uppercase flex items-center gap-2 group"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span> Back to Plans
        </button>

        <div className="bg-white p-10 md:p-12 rounded-[3.5rem] shadow-2xl border-2 border-slate-50 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-orange-500"></div>
          
          <h2 className="text-3xl font-black text-slate-900 mb-2 font-montserrat">Join the Family</h2>
          <p className="text-slate-500 font-bold mb-10">Let's set up Alex's heritage journey. 🦊</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Child's Name</label>
              <input 
                required
                type="text"
                placeholder="e.g. Alex"
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 font-black text-slate-800 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all outline-none"
                value={formData.childName}
                onChange={e => setFormData({...formData, childName: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Parent's Email</label>
              <input 
                required
                type="email"
                placeholder="hello@parents.com"
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 font-black text-slate-800 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all outline-none"
                value={formData.parentEmail}
                onChange={e => setFormData({...formData, parentEmail: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Target Language</label>
                <select 
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-4 font-black text-slate-800 outline-none"
                  value={formData.language}
                  onChange={e => setFormData({...formData, language: e.target.value as Language})}
                >
                  <option value={Language.KYRGYZ}>🇰🇬 Kyrgyz</option>
                  <option value={Language.RUSSIAN}>🇷🇺 Russian</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Current Grade</label>
                <select 
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-4 font-black text-slate-800 outline-none"
                  value={formData.grade}
                  onChange={e => setFormData({...formData, grade: e.target.value as Grade})}
                >
                  {Object.values(Grade).map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>

            <button 
              disabled={isProcessing}
              type="submit"
              className="w-full py-5 bg-slate-900 text-white rounded-3xl font-black text-lg shadow-xl hover:bg-orange-500 transition-all transform active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3 mt-4"
            >
              {isProcessing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Creating Account...
                </>
              ) : (
                <>Unlock Altyn-Tili 🚀</>
              )}
            </button>
          </form>

          <p className="text-[10px] text-slate-400 font-bold text-center mt-8 uppercase tracking-tight">
            Selected Plan: <span className="text-orange-500 font-black">{plans.find(p => p.id === selectedPlan)?.name}</span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-20 animate-in fade-in duration-700">
      <div className="text-center mb-16">
        <h2 className="text-5xl font-black text-slate-900 mb-4 font-montserrat tracking-tight">Language Learning <span className="text-orange-500">Unlocked.</span></h2>
        <p className="text-slate-500 max-w-2xl mx-auto font-bold text-lg">
          Invest in your child's roots. Choose a plan and create an account in less than 2 minutes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => (
          <div 
            key={plan.id} 
            className={`relative p-8 rounded-[3.5rem] transition-all hover:-translate-y-3 flex flex-col border-2 ${
              plan.popular 
                ? 'bg-slate-900 text-white shadow-2xl scale-105 border-orange-500' 
                : `bg-white text-slate-900 border-slate-100 shadow-sm ${plan.color}`
            }`}
          >
            {plan.popular && (
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 px-5 py-1.5 bg-gradient-to-r from-orange-400 to-orange-600 text-white text-[10px] font-black uppercase rounded-full shadow-lg">
                Recommended for Heritage
              </div>
            )}
            <h3 className="text-2xl font-black mb-2 font-montserrat">{plan.name}</h3>
            <p className={`text-sm mb-8 font-bold leading-relaxed ${plan.popular ? 'text-slate-400' : 'text-slate-500'}`}>{plan.description}</p>
            <div className="flex items-baseline gap-1 mb-8">
              <span className="text-5xl font-black">${plan.price}</span>
              <span className="text-lg font-bold opacity-60">/mo</span>
            </div>
            
            <ul className="space-y-4 mb-10 flex-1">
              {plan.features.map((feature, fIdx) => (
                <li key={fIdx} className="flex items-start gap-3 text-sm font-bold">
                  <span className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${plan.popular ? 'bg-orange-500 text-white' : 'bg-slate-900 text-white'}`}>✓</span>
                  {feature}
                </li>
              ))}
            </ul>

            <button 
              onClick={() => handlePlanSelect(plan.id)}
              className={`w-full py-5 rounded-[2rem] font-black transition-all transform active:scale-95 text-lg ${
              plan.popular 
                ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-xl shadow-orange-900/20' 
                : 'bg-white text-slate-900 border-2 border-slate-900 hover:bg-slate-900 hover:text-white'
            }`}>
              Get Started →
            </button>
          </div>
        ))}
      </div>
      
      {/* Social Proof */}
      <div className="mt-24 p-12 bg-white rounded-[4rem] border-2 border-slate-50 shadow-sm flex flex-col md:flex-row items-center gap-12">
        <div className="flex-1">
          <div className="flex gap-1 mb-4">
            {[1,2,3,4,5].map(i => <span key={i} className="text-yellow-400 text-xl">★</span>)}
          </div>
          <h3 className="text-3xl font-black text-slate-900 mb-6 font-montserrat">"Finally, they talk back!"</h3>
          <p className="text-slate-500 text-lg font-bold italic leading-relaxed">
            "My daughter used to only understand basics, but since joining Altyn-Tili, she actually attempts full sentences in Kyrgyz when we call her Grandma. The AI Fox is her best friend!"
          </p>
          <div className="mt-8 flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center font-black text-blue-600">A</div>
            <div>
              <p className="font-black text-slate-900">Aisuluu T.</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Heritage Mom • London</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
          <div className="p-8 bg-orange-50 rounded-[2.5rem] text-center border border-orange-100">
            <p className="text-4xl mb-2">🎓</p>
            <p className="text-2xl font-black text-slate-900">12k+</p>
            <p className="text-[10px] font-black text-slate-400 uppercase">Students</p>
          </div>
          <div className="p-8 bg-slate-900 rounded-[2.5rem] text-center text-white border border-slate-800">
            <p className="text-4xl mb-2">🌍</p>
            <p className="text-2xl font-black">24</p>
            <p className="text-[10px] font-black text-slate-400 uppercase">Countries</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Subscription;
