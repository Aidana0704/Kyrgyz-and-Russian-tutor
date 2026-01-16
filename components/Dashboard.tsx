
import React, { useState, useMemo } from 'react';
import { Progress, Language, Grade } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { generateSpeech, playRawAudio } from '../services/geminiService';
import confetti from 'canvas-confetti';

interface DashboardProps {
  progress: Progress;
  onToggleFavorite: (native: string) => void;
}

const weeklyData = [
  { name: 'Mon', words: 12 },
  { name: 'Tue', words: 19 },
  { name: 'Wed', words: 15 },
  { name: 'Thu', words: 22 },
  { name: 'Fri', words: 30 },
  { name: 'Sat', words: 25 },
  { name: 'Sun', words: 10 },
];

const achievements = [
  { id: 'first_word', title: 'First Word', icon: '🌱', threshold: 1, type: 'vocabularyCount' },
  { id: 'sentence_master', title: 'Sentence Master', icon: '📝', threshold: 10, type: 'lessonsCompleted' },
  { id: 'streak_3', title: '3-Day Fire', icon: '🔥', threshold: 3, type: 'streakDays' },
  { id: 'vocab_50', title: 'Word Explorer', icon: '🕵️‍♂️', threshold: 50, type: 'vocabularyCount' },
  { id: 'vocab_100', title: 'Language King', icon: '👑', threshold: 100, type: 'vocabularyCount' },
  { id: 'lessons_50', title: 'Study Buff', icon: '🏋️‍♂️', threshold: 50, type: 'lessonsCompleted' },
];

const foxQuotes = [
  "Wow! Alex is doing amazing today! 🦊",
  "Consistency is key! Keep up the daily streak! 🔥",
  "Heritage is a treasure. Let's keep digging! 💎",
  "Your current grade level curriculum is looking great!",
  " Kyrgyz and Russian are such beautiful languages! 🇰🇬🇷🇺"
];

const getGradeBadge = (grade: Grade) => {
  switch (grade) {
    case Grade.PRE_K: return "Little Sprout";
    case Grade.KINDERGARTEN: return "Junior Explorer";
    case Grade.FIRST:
    case Grade.SECOND: return "Rising Scholar";
    case Grade.THIRD:
    case Grade.FOURTH: return "Heritage Keeper";
    case Grade.FIFTH: return "Bilingual Leader";
    default: return "Explorer";
  }
};

const Dashboard: React.FC<DashboardProps> = ({ progress, onToggleFavorite }) => {
  const [playingWord, setPlayingWord] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites'>('all');
  const [foxQuote, setFoxQuote] = useState(foxQuotes[0]);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  const filteredWords = useMemo(() => {
    return progress.learnedWords.filter(word => {
      const matchesSearch = word.native.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           word.translation.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter = filterMode === 'all' || word.isFavorite;
      return matchesSearch && matchesFilter;
    });
  }, [progress.learnedWords, searchTerm, filterMode]);

  const handlePlayWord = async (word: string) => {
    setPlayingWord(word);
    try {
      const audioData = await generateSpeech(word, undefined, progress.currentGrade);
      if (audioData) await playRawAudio(audioData);
    } catch (e) {
      console.error(e);
    } finally {
      setPlayingWord(null);
    }
  };

  const cycleFoxQuote = () => {
    const nextIdx = (foxQuotes.indexOf(foxQuote) + 1) % foxQuotes.length;
    setFoxQuote(foxQuotes[nextIdx]);
  };

  const handleClaimReward = () => {
    if (rewardClaimed) return;
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 }
    });
    setRewardClaimed(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h2 className="text-4xl font-black text-slate-900 font-montserrat tracking-tight">Parent Dashboard</h2>
            <span className="bg-slate-900 text-white px-3 py-1 rounded-lg text-[10px] font-black uppercase">{progress.currentGrade}</span>
          </div>
          <p className="text-slate-500 font-bold flex items-center gap-2">
            Viewing progress for Alex • <span className="text-orange-600 font-black">{getGradeBadge(progress.currentGrade)}</span>
          </p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={cycleFoxQuote}
            className="bg-white px-6 py-3 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 group hover:border-orange-200 transition-all active:scale-95"
          >
            <div className="text-3xl group-hover:rotate-12 transition-transform">🦊</div>
            <div className="text-left">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Altyn Says</p>
              <p className="text-sm font-black text-slate-800 line-clamp-1">{foxQuote}</p>
            </div>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {[
          { label: 'Vocabulary', value: progress.vocabularyCount, icon: '📚', color: 'bg-blue-50 text-blue-600', sub: 'Words mastered' },
          { label: 'Lessons', value: progress.lessonsCompleted, icon: '✅', color: 'bg-green-50 text-green-600', sub: 'Sessions completed' },
          { label: 'Day Streak', value: `${progress.streakDays} Days`, icon: '🔥', color: 'bg-orange-50 text-orange-600', sub: 'Daily fire' },
          { label: 'Curriculum', value: progress.currentGrade, icon: '🎓', color: 'bg-purple-50 text-purple-600', sub: 'Target level' },
        ].map((stat, idx) => (
          <div key={idx} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 group">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mb-6 ${stat.color} group-hover:scale-110 transition-transform`}>
              {stat.icon}
            </div>
            <p className="text-xs font-black text-slate-400 mb-1 uppercase tracking-widest">{stat.label}</p>
            <p className="text-3xl font-black text-slate-900 mb-1">{stat.value}</p>
            <p className="text-xs font-bold text-slate-400 italic">{stat.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
        {/* Activity Chart */}
        <div className="lg:col-span-8 bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-2xl font-black text-slate-900 font-montserrat">Learning Pulse</h3>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button className="px-3 py-1.5 rounded-lg text-[10px] font-black bg-white shadow-sm text-slate-800 uppercase">Week</button>
              <button className="px-3 py-1.5 rounded-lg text-[10px] font-black text-slate-400 uppercase">Month</button>
            </div>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 800}} 
                  dy={10}
                />
                <YAxis hide />
                <Tooltip 
                  cursor={{fill: '#f8fafc', radius: 15}}
                  contentStyle={{borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.15)', padding: '16px'}}
                  itemStyle={{fontWeight: 900, color: '#f97316'}}
                />
                <Bar dataKey="words" radius={[15, 15, 15, 15]}>
                  {weeklyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 4 ? '#f97316' : '#e2e8f0'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Milestone Tracker */}
        <div className="lg:col-span-4 flex flex-col gap-8">
          <div className="bg-slate-900 text-white p-10 rounded-[3rem] shadow-2xl relative overflow-hidden flex-1 group border border-slate-800">
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-2xl font-black font-montserrat tracking-tight">Milestone</h3>
                <span className="bg-orange-500 px-3 py-1 rounded-full text-[10px] font-black uppercase shadow-lg shadow-orange-500/20">{progress.currentGrade}</span>
              </div>
              <p className="text-slate-400 text-sm mb-8 leading-relaxed font-bold">
                Alex is only <span className="text-white">8 words</span> away from finishing the <span className="text-orange-400">{progress.currentGrade} core</span> vocabulary!
              </p>
              <div className="w-full bg-slate-800 rounded-full h-6 mb-3 overflow-hidden border border-white/5">
                <div 
                  className="bg-gradient-to-r from-orange-400 to-orange-600 h-full rounded-full transition-all duration-1000 relative"
                  style={{ width: '92%' }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                </div>
              </div>
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                <span>142 / 150 words</span>
                <span className="text-orange-400">92%</span>
              </div>
              <button 
                onClick={handleClaimReward}
                disabled={rewardClaimed}
                className={`mt-10 w-full py-5 rounded-2xl font-black transition-all transform active:scale-95 shadow-xl ${
                  rewardClaimed 
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                    : 'bg-white text-slate-900 hover:bg-orange-500 hover:text-white'
                }`}
              >
                {rewardClaimed ? 'Reward Assigned! 📩' : 'Unlock Grade Reward 🎁'}
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-100 p-8 rounded-[3rem] shadow-sm">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Focus Recommendation</h4>
            <p className="text-slate-700 text-sm font-bold leading-relaxed">
              For <span className="text-orange-500 underline font-black">{progress.currentGrade}</span>, we recommend focusing on <span className="italic">"{getGradeBadge(progress.currentGrade)}"</span> topics today.
            </p>
          </div>
        </div>
      </div>

      {/* Word Journal Section */}
      <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 gap-6">
            <h3 className="text-2xl font-black text-slate-900 font-montserrat">Grade Journal</h3>
            
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:flex-none">
                <input 
                  type="text" 
                  placeholder="Search journal..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold w-full sm:w-48 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {filteredWords.length > 0 ? (
              filteredWords.map((word, i) => (
                <div key={i} className="flex items-center justify-between p-5 bg-slate-50/50 rounded-2xl hover:bg-white hover:shadow-lg border border-transparent hover:border-slate-100 transition-all group">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => onToggleFavorite(word.native)}
                      className={`text-xl transition-all hover:scale-125 ${word.isFavorite ? 'text-orange-500' : 'text-slate-200 grayscale opacity-30 hover:opacity-100'}`}
                    >
                      ⭐
                    </button>
                    <div>
                      <p className="text-lg font-black text-slate-800 tracking-tight">{word.native}</p>
                      <p className="text-sm font-bold text-slate-400">{word.translation}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handlePlayWord(word.native)}
                    disabled={playingWord === word.native}
                    className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-slate-400 hover:text-orange-500 shadow-sm border border-slate-100"
                  >
                    {playingWord === word.native ? (
                      <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                    ) : '🔊'}
                  </button>
                </div>
              ))
            ) : (
              <div className="col-span-full py-20 text-center">
                <p className="text-slate-400 font-black">Alex hasn't learned any {progress.currentGrade} words with this filter yet!</p>
              </div>
            )}
          </div>
      </div>
    </div>
  );
};

export default Dashboard;
