
import React from 'react';
import { AppView, Grade } from '../types';

interface HeroProps {
  setView: (view: AppView) => void;
  currentGrade: Grade;
  setGrade: (grade: Grade) => void;
}

const Hero: React.FC<HeroProps> = ({ setView, currentGrade, setGrade }) => {
  return (
    <div className="relative overflow-hidden bg-white pt-16 pb-24 lg:pt-32 lg:pb-40">
      <div className="container mx-auto px-6 flex flex-col lg:flex-row items-center gap-12">
        <div className="flex-1 text-center lg:text-left">
          <div className="inline-block px-4 py-1.5 mb-6 bg-orange-100 text-orange-600 rounded-full text-sm font-extrabold uppercase tracking-wider">
            Language Heritage for Modern Kids
          </div>
          <h1 className="text-5xl lg:text-7xl font-black text-slate-900 leading-[1.1] mb-6 font-montserrat">
            Don't Let Them Forget Their <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-yellow-500">Roots.</span>
          </h1>
          <p className="text-xl text-slate-600 mb-10 max-w-xl leading-relaxed">
            Personalized Russian & Kyrgyz curriculum for {currentGrade} students. Fun, game-based, and AI-powered.
          </p>
          
          <div className="flex flex-col gap-6 mb-10 items-center lg:items-start">
            <div className="w-full sm:w-64">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Select Student's Grade:</label>
              <select 
                value={currentGrade}
                onChange={(e) => setGrade(e.target.value as Grade)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 font-black text-slate-800 focus:ring-2 focus:ring-orange-500 transition-all outline-none appearance-none cursor-pointer"
              >
                {Object.values(Grade).map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center lg:justify-start">
              <button 
                onClick={() => setView(AppView.TUTOR)}
                className="w-full sm:w-auto px-8 py-4 bg-orange-500 text-white rounded-2xl font-black text-lg shadow-xl shadow-orange-200 hover:bg-orange-600 hover:-translate-y-1 transition-all active:scale-95"
              >
                Start Learning 🦊
              </button>
              <button 
                onClick={() => setView(AppView.PRICING)}
                className="w-full sm:w-auto px-8 py-4 bg-slate-50 text-slate-900 border-2 border-slate-200 rounded-2xl font-black text-lg hover:bg-slate-100 transition-all"
              >
                See Plans
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 relative">
          <div className="relative z-10 rounded-[3rem] overflow-hidden shadow-2xl border-8 border-white">
            <img 
              src="https://images.unsplash.com/photo-1491438590914-bc09fcaaf77a?auto=format&fit=crop&q=80&w=800" 
              alt="Kid learning"
              className="w-full h-auto object-cover"
            />
          </div>
          <div className="absolute -top-6 -right-6 w-32 h-32 bg-yellow-400 rounded-full -z-10 animate-pulse"></div>
          <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-orange-200 rounded-full -z-10 blur-2xl"></div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
