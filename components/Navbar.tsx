
import React from 'react';
import { AppView, Grade } from '../types';

interface NavbarProps {
  currentView: AppView;
  setView: (view: AppView) => void;
  currentGrade: Grade;
}

const Navbar: React.FC<NavbarProps> = ({ currentView, setView, currentGrade }) => {
  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 py-3 flex items-center justify-between">
      <div 
        className="flex items-center gap-2 cursor-pointer"
        onClick={() => setView(AppView.LANDING)}
      >
        <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-200">
          <span className="text-white font-black text-xl">A</span>
        </div>
        <div className="hidden sm:block">
          <span className="text-xl font-black text-slate-800 tracking-tight font-montserrat">ALTYN-TILI</span>
          <p className="text-[8px] font-black text-orange-500 uppercase tracking-widest -mt-1">{currentGrade} Level</p>
        </div>
      </div>

      <div className="flex items-center gap-4 sm:gap-6">
        <button 
          onClick={() => setView(AppView.DASHBOARD)}
          className={`text-sm font-bold transition-colors ${currentView === AppView.DASHBOARD ? 'text-orange-500' : 'text-slate-500 hover:text-orange-400'}`}
        >
          Progress
        </button>
        <button 
          onClick={() => setView(AppView.TUTOR)}
          className={`text-sm font-bold transition-colors ${currentView === AppView.TUTOR ? 'text-orange-500' : 'text-slate-500 hover:text-orange-400'}`}
        >
          AI Fox
        </button>
        <button 
          onClick={() => setView(AppView.LIBRARY)}
          className={`text-sm font-bold transition-colors ${currentView === AppView.LIBRARY ? 'text-orange-500' : 'text-slate-500 hover:text-orange-400'}`}
        >
          Library
        </button>
        <button 
          onClick={() => setView(AppView.GAMES)}
          className={`text-sm font-bold transition-colors ${currentView === AppView.GAMES ? 'text-orange-500' : 'text-slate-500 hover:text-orange-400'}`}
        >
          Games
        </button>
        <button 
          onClick={() => setView(AppView.PRICING)}
          className="px-4 py-2 bg-slate-900 text-white rounded-full text-xs font-bold hover:bg-slate-800 transition-all shadow-md active:scale-95"
        >
          Join
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
