
import React, { useState, useEffect } from 'react';
import { AppView, Progress, Language, LearnedWord, Grade, Story } from './types';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Dashboard from './components/Dashboard';
import AITutor from './components/AITutor';
import GamesHub from './components/GamesHub';
import Library from './components/Library';
import Subscription from './components/Subscription';

const App: React.FC = () => {
  const [currentView, setView] = useState<AppView>(AppView.LANDING);
  const [currentLanguage, setCurrentLanguage] = useState<Language>(Language.KYRGYZ);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [userName, setUserName] = useState('Alex');
  
  const [progress, setProgress] = useState<Progress>(() => {
    const saved = localStorage.getItem('altyn_tili_progress');
    if (saved) return JSON.parse(saved);
    return {
      vocabularyCount: 142,
      lessonsCompleted: 18,
      streakDays: 5,
      lastLanguage: Language.KYRGYZ,
      currentGrade: Grade.KINDERGARTEN,
      learnedWords: [
        { native: 'Достук', translation: 'Friendship', date: '2024-05-20', isFavorite: true },
        { native: 'Үй-бүлө', translation: 'Family', date: '2024-05-21' },
        { native: 'Күн', translation: 'Sun', date: '2024-05-22' },
        { native: 'Салам', translation: 'Hello', date: '2024-05-22', isFavorite: true },
      ],
      savedStories: []
    };
  });

  useEffect(() => {
    localStorage.setItem('altyn_tili_progress', JSON.stringify(progress));
  }, [progress]);

  const handleProgressUpdate = (count: number, newWords?: { native: string, translation: string }[]) => {
    setProgress(prev => {
      const addedWords: LearnedWord[] = newWords ? newWords.map(w => ({
        ...w,
        date: new Date().toISOString().split('T')[0],
        isFavorite: false
      })) : [];
      
      const filteredNewWords = addedWords.filter(nw => 
        !prev.learnedWords.some(pw => pw.native === nw.native)
      );

      return {
        ...prev,
        vocabularyCount: prev.vocabularyCount + count,
        lastLanguage: currentLanguage,
        learnedWords: [...prev.learnedWords, ...filteredNewWords].slice(-100)
      };
    });
  };

  const handleSaveStory = (story: Story) => {
    setProgress(prev => {
      const currentStories = prev.savedStories || [];
      if (currentStories.some(s => s.id === story.id)) return prev;
      return {
        ...prev,
        savedStories: [
          { ...story, dateCreated: new Date().toLocaleDateString() },
          ...currentStories
        ].slice(0, 20) // Keep last 20 stories
      };
    });
  };

  const handleDeleteStory = (id: string) => {
    setProgress(prev => ({
      ...prev,
      savedStories: (prev.savedStories || []).filter(s => s.id !== id)
    }));
  };

  const handleGradeChange = (grade: Grade) => {
    setProgress(prev => ({ ...prev, currentGrade: grade }));
  };

  const handleSubscriptionSuccess = (details: { name: string; email: string; plan: string; grade: Grade; language: Language }) => {
    setIsSubscribed(true);
    setUserName(details.name);
    setCurrentLanguage(details.language);
    setProgress(prev => ({
      ...prev,
      currentGrade: details.grade
    }));
    setView(AppView.DASHBOARD);
  };

  const toggleFavoriteWord = (native: string) => {
    setProgress(prev => ({
      ...prev,
      learnedWords: prev.learnedWords.map(w => 
        w.native === native ? { ...w, isFavorite: !w.isFavorite } : w
      )
    }));
  };

  const renderView = () => {
    switch (currentView) {
      case AppView.LANDING:
        return <Hero setView={setView} currentGrade={progress.currentGrade} setGrade={handleGradeChange} />;
      case AppView.DASHBOARD:
        return <Dashboard progress={progress} onToggleFavorite={toggleFavoriteWord} />;
      case AppView.TUTOR:
        return <AITutor progress={progress} currentLanguage={currentLanguage} setCurrentLanguage={setCurrentLanguage} onProgressUpdate={(c) => handleProgressUpdate(c)} />;
      case AppView.LIBRARY:
        return (
          <Library 
            progress={progress} 
            currentLanguage={currentLanguage} 
            onProgressUpdate={(c) => handleProgressUpdate(c)} 
            onSaveStory={handleSaveStory}
            onDeleteStory={handleDeleteStory}
          />
        );
      case AppView.GAMES:
        return <GamesHub progress={progress} currentLanguage={currentLanguage} setCurrentLanguage={setCurrentLanguage} onProgressUpdate={handleProgressUpdate} />;
      case AppView.PRICING:
        return <Subscription onSubscribe={handleSubscriptionSuccess} currentGrade={progress.currentGrade} />;
      default:
        return <Hero setView={setView} currentGrade={progress.currentGrade} setGrade={handleGradeChange} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfd]">
      <Navbar currentView={currentView} setView={setView} currentGrade={progress.currentGrade} />
      
      <main className="animate-in fade-in duration-500">
        {isSubscribed && currentView !== AppView.LANDING && (
          <div className="bg-orange-500 text-white text-[10px] font-black uppercase tracking-widest py-1.5 text-center">
            {userName}'s Heritage Pass • Active Member
          </div>
        )}
        {renderView()}
      </main>

      {currentView !== AppView.TUTOR && currentView !== AppView.GAMES && currentView !== AppView.LIBRARY && (
        <div className="fixed bottom-8 right-8 z-40 group">
          <button 
            onClick={() => setView(AppView.GAMES)}
            className="flex items-center gap-3 bg-orange-500 text-white pl-5 pr-7 py-5 rounded-full shadow-2xl shadow-orange-300 hover:scale-110 transition-all active:scale-95 group"
          >
            <span className="text-3xl group-hover:rotate-12 transition-transform">🎮</span>
            <span className="font-black text-lg">Play Games</span>
          </button>
        </div>
      )}

      <footer className="bg-slate-50 border-t border-slate-100 py-16 px-6 mt-20">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white font-black text-xl">A</div>
            <span className="font-black text-slate-900 text-2xl font-montserrat tracking-tight">ALTYN-TILI</span>
          </div>
          <p className="text-sm font-bold text-slate-400">© 2024 Altyn-Tili. Helping {progress.currentGrade} students thrive.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
