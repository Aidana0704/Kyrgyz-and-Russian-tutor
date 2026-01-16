
import React, { useState, useEffect, useRef } from 'react';
import { Language, TutorMode, VocabPair, SentenceGame, SoundIdentifyGame, ImageQuizGame, CultureQuizGame, Progress, Difficulty, GameStats, StatsStorage, Grade } from '../types';
import { generateVocabGame, generateSentenceGame, generateListenRepeatTask, generateSoundIdentifyTask, generateImageQuizTask, generateCultureQuizTask, generateSpeech, playRawAudio, checkPronunciation } from '../services/geminiService';
import confetti from 'canvas-confetti';

interface GamesHubProps {
  progress: Progress;
  currentLanguage: Language;
  setCurrentLanguage: (lang: Language) => void;
  onProgressUpdate: (count: number, newWords?: { native: string, translation: string }[]) => void;
}

const STORAGE_KEY = 'altyn_tili_game_stats';

const GamesHub: React.FC<GamesHubProps> = ({ progress, currentLanguage, setCurrentLanguage, onProgressUpdate }) => {
  const [selectedGame, setSelectedGame] = useState<TutorMode | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.EASY);
  const [isLoading, setIsLoading] = useState(false);
  const [gameFeedback, setGameFeedback] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [showStats, setShowStats] = useState(false);
  
  // Game Stats State
  const [stats, setStats] = useState<StatsStorage>({});

  // Individual Game States
  const [vocabPairs, setVocabPairs] = useState<VocabPair[]>([]);
  const [shuffledOptions, setShuffledOptions] = useState<{ id: string, text: string, type: 'native' | 'translation' }[]>([]);
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  
  const [sentenceGame, setSentenceGame] = useState<SentenceGame | null>(null);
  const [sentenceDraft, setSentenceDraft] = useState<string[]>([]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [structuralHint, setStructuralHint] = useState<string | null>(null);
  
  const [listenPhrase, setListenPhrase] = useState<{ native: string, translation: string } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const [soundGame, setSoundGame] = useState<SoundIdentifyGame | null>(null);
  const [soundAttempts, setSoundAttempts] = useState(0);

  const [imageGame, setImageGame] = useState<ImageQuizGame | null>(null);
  const [imageAttempts, setImageAttempts] = useState(0);

  const [cultureGame, setCultureGame] = useState<CultureQuizGame | null>(null);
  const [cultureAttempts, setCultureAttempts] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Theme Configuration based on Grade and Language
  const getThemeConfig = (grade: Grade, language: Language) => {
    const isYoung = [Grade.PRE_K, Grade.KINDERGARTEN, Grade.FIRST].includes(grade);
    const isMid = [Grade.SECOND, Grade.THIRD].includes(grade);
    
    // Base Colors
    let containerBg = 'bg-white';
    let accentColor = 'orange-500';
    let cardBg = 'bg-slate-50';
    let titleColor = 'text-slate-900';
    let patternOpacity = 'opacity-5';

    if (isYoung) {
      containerBg = 'bg-yellow-50/30';
      accentColor = 'pink-500';
      cardBg = 'bg-white';
      titleColor = 'text-pink-600';
    } else if (isMid) {
      containerBg = 'bg-indigo-50/20';
      accentColor = 'indigo-600';
      cardBg = 'bg-indigo-50/30';
      titleColor = 'text-indigo-900';
    } else {
      containerBg = 'bg-slate-900';
      accentColor = 'emerald-400';
      cardBg = 'bg-slate-800';
      titleColor = 'text-white';
      patternOpacity = 'opacity-10';
    }

    // Language Accent Patterns
    const languagePattern = language === Language.KYRGYZ 
      ? "url(\"data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 0l2 18h18L22 22l18 18-18-2-2 18-2-18L0 40l18-18L0 0h18z' fill='%23f97316' fill-opacity='1' fill-rule='evenodd'/%3E%3C/svg%3E\")"
      : "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ef4444' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")";

    return { containerBg, accentColor, cardBg, titleColor, languagePattern, patternOpacity, isDark: !isYoung && !isMid };
  };

  const theme = getThemeConfig(progress.currentGrade, currentLanguage);

  // Load stats from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setStats(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse stats", e);
      }
    }
  }, []);

  const updateGameStats = (gameType: TutorMode, score: number, accuracy: number) => {
    setStats(prev => {
      const current = prev[gameType] || { played: 0, totalScore: 0, totalAccuracy: 0 };
      const updated = {
        played: current.played + 1,
        totalScore: current.totalScore + score,
        totalAccuracy: current.totalAccuracy + accuracy
      };
      const newState = { ...prev, [gameType]: updated };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
      return newState;
    });
  };

  const triggerCelebration = () => {
    setIsSuccess(true);
    confetti({ 
      particleCount: 150, 
      spread: 70, 
      origin: { y: 0.6 },
      colors: difficulty === Difficulty.HARD ? ['#ef4444', '#f59e0b', '#10b981'] : undefined
    });
  };

  const handleAPIError = (error: any) => {
    console.error(error);
    const isQuotaError = error?.message?.includes('429') || error?.status === 429;
    setErrorStatus(isQuotaError ? "Altyn is resting. Try again in 1 minute! 🦊💤" : "Error connecting to tutor.");
  };

  const initVocabGame = async () => {
    setIsLoading(true);
    setErrorStatus(null);
    setMatchedIds([]);
    setGameFeedback(null);
    setIsSuccess(false);
    setSelectedCards([]);
    setMistakes(0);
    try {
      const data = await generateVocabGame(currentLanguage, progress.currentGrade, difficulty);
      setVocabPairs(data);
      const options = [
        ...data.map((p: VocabPair) => ({ id: p.native, text: p.native, type: 'native' })),
        ...data.map((p: VocabPair) => ({ id: p.native, text: p.translation, type: 'translation' }))
      ].sort(() => Math.random() - 0.5);
      setShuffledOptions(options);
    } catch (e) { handleAPIError(e); }
    setIsLoading(false);
  };

  const initSentenceGame = async () => {
    setIsLoading(true);
    setErrorStatus(null);
    setSentenceDraft([]);
    setHintsUsed(0);
    setStructuralHint(null);
    setGameFeedback(null);
    setIsSuccess(false);
    try {
      const data = await generateSentenceGame(currentLanguage, progress.currentGrade, difficulty);
      setSentenceGame(data);
    } catch (e) { handleAPIError(e); }
    setIsLoading(false);
  };

  const initListenRepeatGame = async () => {
    setIsLoading(true);
    setErrorStatus(null);
    setGameFeedback(null);
    setIsSuccess(false);
    try {
      const data = await generateListenRepeatTask(currentLanguage, progress.currentGrade, difficulty);
      setListenPhrase(data);
      const audioData = await generateSpeech(data.native, difficulty, progress.currentGrade);
      if (audioData) await playRawAudio(audioData);
    } catch (e) { handleAPIError(e); }
    setIsLoading(false);
  };

  const initSoundIdentifyGame = async () => {
    setIsLoading(true);
    setErrorStatus(null);
    setGameFeedback(null);
    setIsSuccess(false);
    setSoundAttempts(0);
    try {
      const data = await generateSoundIdentifyTask(currentLanguage, progress.currentGrade, difficulty);
      setSoundGame(data);
      const audioData = await generateSpeech(data.soundOnomatopoeia, difficulty, progress.currentGrade);
      if (audioData) await playRawAudio(audioData);
    } catch (e) { handleAPIError(e); }
    setIsLoading(false);
  };

  const initImageQuizGame = async () => {
    setIsLoading(true);
    setErrorStatus(null);
    setGameFeedback(null);
    setIsSuccess(false);
    setImageAttempts(0);
    try {
      const data = await generateImageQuizTask(currentLanguage, progress.currentGrade, difficulty);
      setImageGame(data);
    } catch (e) { handleAPIError(e); }
    setIsLoading(false);
  };

  const initCultureQuizGame = async () => {
    setIsLoading(true);
    setErrorStatus(null);
    setGameFeedback(null);
    setIsSuccess(false);
    setCultureAttempts(0);
    try {
      const data = await generateCultureQuizTask(currentLanguage, progress.currentGrade, difficulty);
      setCultureGame(data);
    } catch (e) { handleAPIError(e); }
    setIsLoading(false);
  };

  useEffect(() => {
    if (selectedGame === TutorMode.VOCAB_MATCH) initVocabGame();
    if (selectedGame === TutorMode.SENTENCE_BUILDER) initSentenceGame();
    if (selectedGame === TutorMode.LISTEN_REPEAT) initListenRepeatGame();
    if (selectedGame === TutorMode.IDENTIFY_SOUND) initSoundIdentifyGame();
    if (selectedGame === TutorMode.IMAGE_QUIZ) initImageQuizGame();
    if (selectedGame === TutorMode.CULTURE_QUIZ) initCultureQuizGame();
  }, [selectedGame, currentLanguage, difficulty, progress.currentGrade]);

  const handleCardClick = (id: string, index: number) => {
    const key = `${id}-${index}`;
    if (selectedCards.includes(key) || matchedIds.includes(id)) return;
    const newSelected = [...selectedCards, key];
    setSelectedCards(newSelected);
    if (newSelected.length === 2) {
      const [first, second] = newSelected;
      if (first.split('-')[0] === second.split('-')[0]) {
        const nativeId = first.split('-')[0];
        setMatchedIds(prev => [...prev, nativeId]);
        const pair = vocabPairs.find(p => p.native === nativeId);
        onProgressUpdate(1, pair ? [pair] : []);
        if (matchedIds.length + 1 === vocabPairs.length) {
          const totalAttempts = matchedIds.length + 1 + mistakes;
          const accuracy = Math.round(((matchedIds.length + 1) / totalAttempts) * 100);
          const score = Math.max(10, 100 - (mistakes * 5));
          updateGameStats(TutorMode.VOCAB_MATCH, score, accuracy);
          setGameFeedback(`Mastered Grade ${progress.currentGrade} Vocab! 🧩`);
          triggerCelebration();
        }
      } else {
        setMistakes(prev => prev + 1);
      }
      setTimeout(() => setSelectedCards([]), 600);
    }
  };

  const handleWordClick = (word: string, fromDraft: boolean) => {
    if (fromDraft) setSentenceDraft(prev => prev.filter((_, i) => i !== prev.indexOf(word)));
    else setSentenceDraft(prev => [...prev, word]);
    setStructuralHint(null);
  };

  const checkSentence = () => {
    if (!sentenceGame) return;
    const userResult = sentenceDraft.join(' ').toLowerCase().replace(/[.,!?]/g, '').trim();
    const targetResult = sentenceGame.native.toLowerCase().replace(/[.,!?]/g, '').trim();
    if (userResult === targetResult) {
      const accuracy = Math.max(0, 100 - (hintsUsed * 25));
      const score = Math.max(10, 100 - (hintsUsed * 15));
      updateGameStats(TutorMode.SENTENCE_BUILDER, score, accuracy);
      setGameFeedback(`Excellent ${progress.currentGrade} work! 🏗️`);
      triggerCelebration();
      onProgressUpdate(difficulty === Difficulty.HARD ? 10 : 5, [{ native: sentenceGame.native, translation: sentenceGame.english }]);
    } else {
      setGameFeedback("Not quite right yet! Try again. 🤔");
      setStructuralHint("Click the lightbulb for a hint!");
    }
  };

  const handleSoundOptionClick = (option: string) => {
    if (!soundGame || isSuccess) return;
    setSoundAttempts(prev => prev + 1);
    if (option === soundGame.correctAnswer) {
      const accuracy = Math.round((1 / (soundAttempts + 1)) * 100);
      updateGameStats(TutorMode.IDENTIFY_SOUND, 100, accuracy);
      setGameFeedback(`Spot on! 🎯 That's a ${soundGame.correctAnswer}!`);
      triggerCelebration();
      onProgressUpdate(5, [{ native: soundGame.correctAnswer, translation: soundGame.translation }]);
    } else {
      setGameFeedback("Not quite! Listen again. 👂");
    }
  };

  const handleImageOptionClick = (option: string) => {
    if (!imageGame || isSuccess) return;
    setImageAttempts(prev => prev + 1);
    if (option === imageGame.targetWord) {
      const accuracy = Math.round((1 / (imageAttempts + 1)) * 100);
      updateGameStats(TutorMode.IMAGE_QUIZ, 100, accuracy);
      setGameFeedback(`Perfect! 🖼️ That is indeed a ${imageGame.targetWord}!`);
      triggerCelebration();
      onProgressUpdate(5, [{ native: imageGame.targetWord, translation: imageGame.translation }]);
    } else {
      setGameFeedback("Not that one! Look closer at the picture. 👀");
    }
  };

  const handleCultureOptionClick = (option: string) => {
    if (!cultureGame || isSuccess) return;
    setCultureAttempts(prev => prev + 1);
    if (option === cultureGame.correctAnswer) {
      const accuracy = Math.round((1 / (cultureAttempts + 1)) * 100);
      updateGameStats(TutorMode.CULTURE_QUIZ, 120, accuracy);
      setGameFeedback(`Great job! 🌍 ${cultureGame.explanation}`);
      triggerCelebration();
      onProgressUpdate(15);
    } else {
      setGameFeedback("Try another answer! Think about what we learned. 📚");
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = (event) => audioChunksRef.current.push(event.data);
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          setIsTyping(true);
          try {
            const feedback = await checkPronunciation(listenPhrase?.native || '', base64Audio, 'audio/webm', currentLanguage, progress.currentGrade, difficulty);
            setGameFeedback(feedback);
            if (feedback.toLowerCase().includes('great') || feedback.toLowerCase().includes('excellent') || feedback.toLowerCase().includes('job')) {
              updateGameStats(TutorMode.LISTEN_REPEAT, 100, 100);
              triggerCelebration();
              if (listenPhrase) onProgressUpdate(5, [listenPhrase]);
            }
          } catch (e) { handleAPIError(e); }
          finally { setIsTyping(false); }
        };
      };
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) { console.error(err); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
    }
  };

  const getDifficultyColor = (d: Difficulty) => {
    switch (d) {
      case Difficulty.EASY: return 'text-green-600 border-green-200 bg-green-50';
      case Difficulty.MEDIUM: return 'text-orange-600 border-orange-200 bg-orange-50';
      case Difficulty.HARD: return 'text-red-600 border-red-200 bg-red-50';
      default: return 'text-slate-600 border-slate-200 bg-slate-50';
    }
  };

  const renderStats = () => (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-12 animate-in slide-in-from-top-4">
      {[
        { id: TutorMode.VOCAB_MATCH, title: 'Match', icon: '🧩' },
        { id: TutorMode.SENTENCE_BUILDER, title: 'Build', icon: '🏗️' },
        { id: TutorMode.LISTEN_REPEAT, title: 'Repeat', icon: '🗣️' },
        { id: TutorMode.IDENTIFY_SOUND, title: 'Sound', icon: '🔊' },
        { id: TutorMode.IMAGE_QUIZ, title: 'Picture', icon: '🖼️' },
        { id: TutorMode.CULTURE_QUIZ, title: 'Culture', icon: '🌍' }
      ].map(game => {
        const s = stats[game.id as TutorMode] || { played: 0, totalScore: 0, totalAccuracy: 0 };
        const avgScore = s.played ? Math.round(s.totalScore / s.played) : 0;
        const avgAccuracy = s.played ? Math.round(s.totalAccuracy / s.played) : 0;
        return (
          <div key={game.id} className={`${theme.isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} p-4 rounded-[1.5rem] border shadow-sm flex flex-col items-center text-center transition-colors`}>
            <span className="text-xl mb-2">{game.icon}</span>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter mb-1">{game.title}</p>
            <p className={`text-xs font-black ${theme.isDark ? 'text-slate-300' : 'text-slate-800'}`}>{s.played} Played</p>
            <p className="text-[10px] font-black text-orange-500">{avgAccuracy}% Acc</p>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className={`min-h-[calc(100vh-80px)] transition-all duration-700 ${theme.containerBg} relative overflow-hidden px-4 py-12`}>
      {/* Dynamic Background Pattern */}
      <div 
        className={`absolute inset-0 pointer-events-none ${theme.patternOpacity} transition-opacity duration-1000`} 
        style={{ backgroundImage: theme.languagePattern }}
      />
      
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h2 className={`text-4xl font-black ${theme.isDark ? 'text-white' : 'text-slate-900'} font-montserrat tracking-tight transition-colors`}>
                Game Center
              </h2>
              <span className={`px-3 py-1 ${theme.isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-orange-100 text-orange-600'} rounded-lg text-[10px] font-black uppercase transition-colors`}>
                {progress.currentGrade}
              </span>
            </div>
            <p className={`${theme.isDark ? 'text-slate-400' : 'text-slate-500'} font-bold transition-colors`}>
              Tailored challenges for your {progress.currentGrade} level. 🎯
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowStats(!showStats)}
              className={`px-6 py-3 rounded-2xl font-black text-xs transition-all border ${
                showStats 
                  ? (theme.isDark ? 'bg-emerald-400 text-slate-900 border-emerald-400' : 'bg-slate-900 text-white border-slate-900') 
                  : (theme.isDark ? 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-400' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300')
              }`}
            >
              {showStats ? 'Close Stats' : 'Stats 📈'}
            </button>
            {!selectedGame && (
              <div className={`flex ${theme.isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'} p-1.5 rounded-2xl border transition-colors`}>
                {Object.values(Difficulty).map(d => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                      difficulty === d 
                        ? (theme.isDark ? 'bg-emerald-400 shadow-sm text-slate-900' : 'bg-white shadow-sm text-orange-600') 
                        : (theme.isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-400 hover:text-slate-600')
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {showStats && renderStats()}

        {!selectedGame ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[
              { id: TutorMode.VOCAB_MATCH, title: 'Word Match', icon: '🧩', desc: 'Pair words correctly.' },
              { id: TutorMode.SENTENCE_BUILDER, title: 'Sentence Build', icon: '🏗️', desc: 'Unscramble phrases.' },
              { id: TutorMode.LISTEN_REPEAT, title: 'Listen & Repeat', icon: '🗣️', desc: 'Say it out loud.' },
              { id: TutorMode.IDENTIFY_SOUND, title: 'Identify Sound', icon: '🔊', desc: 'Pick the source.' },
              { id: TutorMode.IMAGE_QUIZ, title: 'Picture Quiz', icon: '🖼️', desc: 'Identify the image.' },
              { id: TutorMode.CULTURE_QUIZ, title: 'Culture Quiz', icon: '🌍', desc: 'Heritage trivia.' }
            ].map(game => (
              <button
                key={game.id}
                onClick={() => { setSelectedGame(game.id as TutorMode); setShowStats(false); }}
                className={`${theme.cardBg} p-6 rounded-[2.5rem] border-2 ${theme.isDark ? 'border-slate-800 hover:border-emerald-400 shadow-2xl shadow-emerald-900/10' : 'border-slate-100 hover:border-orange-200 hover:shadow-xl'} hover:-translate-y-1 transition-all text-left group`}
              >
                <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">{game.icon}</div>
                <h3 className={`text-lg font-black ${theme.isDark ? 'text-white' : 'text-slate-900'} mb-1 transition-colors`}>{game.title}</h3>
                <p className={`${theme.isDark ? 'text-slate-500' : 'text-slate-400'} font-bold text-[10px] leading-tight uppercase tracking-widest transition-colors`}>
                  {game.desc}
                </p>
              </button>
            ))}
          </div>
        ) : (
          <div className={`${theme.isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} p-8 md:p-12 rounded-[3.5rem] shadow-xl border relative overflow-hidden max-w-4xl mx-auto transition-colors`}>
            <button 
              onClick={() => setSelectedGame(null)}
              className={`${theme.isDark ? 'text-slate-500 hover:text-emerald-400' : 'text-slate-400 hover:text-slate-600'} absolute top-8 right-8 font-black text-sm uppercase flex items-center gap-2 transition-colors`}
            >
              ← Back
            </button>

            <div className="mb-10 text-center md:text-left">
              <div className={`inline-block px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest mb-4 border ${getDifficultyColor(difficulty)}`}>
                {difficulty} Mode
              </div>
              <h3 className={`text-3xl font-black ${theme.isDark ? 'text-white' : 'text-slate-900'} font-montserrat transition-colors`}>
                {selectedGame === TutorMode.VOCAB_MATCH && 'Vocabulary Match'}
                {selectedGame === TutorMode.SENTENCE_BUILDER && 'Sentence Builder'}
                {selectedGame === TutorMode.LISTEN_REPEAT && 'Pronunciation Lab'}
                {selectedGame === TutorMode.IDENTIFY_SOUND && 'Identify the Sound'}
                {selectedGame === TutorMode.IMAGE_QUIZ && 'Picture Quiz'}
                {selectedGame === TutorMode.CULTURE_QUIZ && 'Heritage Culture Quest'}
              </h3>
            </div>

            {isLoading ? (
              <div className="py-20 flex flex-col items-center">
                <div className={`w-16 h-16 border-4 ${theme.isDark ? 'border-emerald-400' : 'border-orange-500'} border-t-transparent rounded-full animate-spin mb-6`}></div>
                <p className={`${theme.isDark ? 'text-slate-500' : 'text-slate-400'} font-black animate-pulse transition-colors`}>Building your grade-matched challenge...</p>
              </div>
            ) : errorStatus ? (
              <div className="py-20 text-center">
                <div className="text-6xl mb-6">🦊💤</div>
                <p className={`text-xl font-black ${theme.isDark ? 'text-slate-300' : 'text-slate-700'} mb-6`}>{errorStatus}</p>
                <button 
                  onClick={() => setSelectedGame(null)} 
                  className={`px-8 py-3 ${theme.isDark ? 'bg-emerald-400 text-slate-900' : 'bg-orange-500 text-white'} rounded-xl font-black transition-colors`}
                >
                  Go Back
                </button>
              </div>
            ) : (
              <div className="animate-in fade-in zoom-in duration-500">
                {selectedGame === TutorMode.VOCAB_MATCH && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {shuffledOptions.map((opt, idx) => {
                      const isSelected = selectedCards.some(c => c.split('-')[1] === idx.toString());
                      const isMatched = matchedIds.includes(opt.id);
                      return (
                        <button
                          key={idx}
                          onClick={() => handleCardClick(opt.id, idx)}
                          disabled={isMatched}
                          className={`h-32 rounded-[2rem] p-4 text-sm font-black transition-all shadow-sm border-2 ${
                            isMatched ? (theme.isDark ? 'bg-emerald-900/20 border-emerald-900 text-emerald-600 opacity-50' : 'bg-green-50 border-green-200 text-green-600 opacity-50') :
                            isSelected ? (theme.isDark ? 'bg-emerald-400 border-emerald-500 text-slate-900 scale-95' : 'bg-orange-500 border-orange-600 text-white scale-95') :
                            (theme.isDark ? 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600 hover:border-emerald-400' : 'bg-slate-50 border-slate-100 text-slate-700 hover:bg-white hover:shadow-lg')
                          }`}
                        >
                          {opt.text}
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedGame === TutorMode.SENTENCE_BUILDER && sentenceGame && (
                  <div className="space-y-8">
                    <div className={`${theme.isDark ? 'bg-slate-900 border-slate-700' : 'bg-blue-50 border-blue-100'} p-8 rounded-[2.5rem] border-2 transition-colors`}>
                      <p className={`text-2xl font-black ${theme.isDark ? 'text-white' : 'text-blue-900'} leading-tight`}>
                        "{sentenceGame.english}"
                      </p>
                    </div>
                    <div className={`${theme.isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'} min-h-[100px] p-6 rounded-[2.5rem] border-2 border-dashed flex flex-wrap gap-3 items-center transition-colors`}>
                      {sentenceDraft.map((word, i) => (
                        <button key={i} onClick={() => handleWordClick(word, true)} className={`px-4 py-2 ${theme.isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-red-900/30' : 'bg-white border-slate-200 text-slate-800 hover:bg-red-50'} rounded-xl shadow-sm border font-black transition-all`}>
                          {word}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-3 justify-center">
                      {sentenceGame.scrambled.filter(w => !sentenceDraft.includes(w)).map((word, i) => (
                        <button key={i} onClick={() => handleWordClick(word, false)} className={`px-6 py-3 ${theme.isDark ? 'bg-slate-700 border-slate-600 text-slate-200 hover:border-emerald-400' : 'bg-white border-slate-200 text-slate-700 hover:border-orange-500'} rounded-2xl shadow-sm border font-black transition-all`}>
                          {word}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-4">
                      <button 
                        onClick={checkSentence} 
                        className={`flex-1 py-5 ${theme.isDark ? 'bg-emerald-400 text-slate-900 shadow-emerald-900/20' : 'bg-orange-500 text-white shadow-orange-100'} rounded-[2rem] font-black shadow-xl hover:scale-[1.02] transition-all active:scale-95`}
                      >
                        Check Answer
                      </button>
                    </div>
                  </div>
                )}

                {selectedGame === TutorMode.LISTEN_REPEAT && listenPhrase && (
                  <div className="flex flex-col items-center space-y-8">
                    <div className="text-center">
                      <p className={`text-4xl md:text-5xl font-black ${theme.isDark ? 'text-white' : 'text-slate-900'} mb-4 transition-colors`}>
                        {listenPhrase.native}
                      </p>
                      <p className={`text-xl font-bold ${theme.isDark ? 'text-slate-500' : 'text-slate-400'} transition-colors`}>
                        "{listenPhrase.translation}"
                      </p>
                    </div>
                    <div className="flex gap-6">
                      <button 
                        onClick={async () => {
                          const audio = await generateSpeech(listenPhrase.native, difficulty, progress.currentGrade);
                          if (audio) await playRawAudio(audio);
                        }} 
                        className={`w-24 h-24 ${theme.isDark ? 'bg-slate-700 border-slate-600 text-slate-300 hover:border-emerald-400' : 'bg-white border-slate-100 text-slate-400 hover:text-orange-500'} rounded-[2.5rem] border-2 flex items-center justify-center text-4xl shadow-sm transition-all`}
                      >
                        🔊
                      </button>
                      <button 
                        onMouseDown={startRecording} 
                        onMouseUp={stopRecording} 
                        className={`w-24 h-24 rounded-[2.5rem] flex items-center justify-center text-4xl shadow-lg transition-all ${
                          isRecording 
                            ? (theme.isDark ? 'bg-red-600 text-white scale-110 animate-pulse' : 'bg-red-500 text-white scale-110 animate-pulse') 
                            : (theme.isDark ? 'bg-emerald-400 text-slate-900 hover:scale-110 active:scale-95' : 'bg-orange-500 text-white hover:scale-110 active:scale-95')
                        }`}
                      >
                        {isRecording ? '⏹️' : '🎤'}
                      </button>
                    </div>
                  </div>
                )}

                {selectedGame === TutorMode.IDENTIFY_SOUND && soundGame && (
                  <div className="flex flex-col items-center space-y-12">
                    <button 
                      onClick={async () => {
                        const audio = await generateSpeech(soundGame.soundOnomatopoeia, difficulty, progress.currentGrade);
                        if (audio) await playRawAudio(audio);
                      }} 
                      className={`w-48 h-48 ${theme.isDark ? 'bg-slate-700 border-slate-600 shadow-emerald-900/10' : 'bg-white border-slate-100 shadow-xl'} border-4 rounded-[4rem] flex flex-col items-center justify-center hover:scale-105 transition-all group relative`}
                    >
                      <span className="text-7xl mb-2 group-hover:scale-125 transition-transform">👂</span>
                      <span className={`font-black ${theme.isDark ? 'text-slate-500' : 'text-slate-400'} uppercase text-[10px] tracking-widest`}>Listen</span>
                    </button>
                    <div className="grid grid-cols-2 gap-6 w-full max-w-2xl">
                      {soundGame.options.map((option, idx) => (
                        <button 
                          key={idx} 
                          onClick={() => handleSoundOptionClick(option)} 
                          className={`py-8 px-6 rounded-[2.5rem] border-2 font-black text-xl transition-all ${
                            theme.isDark ? 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600 hover:border-emerald-400' : 'bg-slate-50 border-slate-100 text-slate-700 hover:bg-white hover:border-orange-500 hover:shadow-xl'
                          } active:scale-95`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedGame === TutorMode.IMAGE_QUIZ && imageGame && (
                  <div className="flex flex-col items-center space-y-12">
                    <div className={`w-64 h-64 ${theme.isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-white'} rounded-[3rem] overflow-hidden border-4 shadow-xl relative transition-colors`}>
                      {imageGame.imageUrl ? (
                        <img src={imageGame.imageUrl} alt="Quiz target" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">🖼️</div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-6 w-full max-w-2xl">
                      {imageGame.options.map((option, idx) => (
                        <button 
                          key={idx} 
                          onClick={() => handleImageOptionClick(option)} 
                          className={`py-8 px-6 rounded-[2.5rem] border-2 font-black text-xl transition-all ${
                            theme.isDark ? 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600 hover:border-emerald-400' : 'bg-slate-50 border-slate-100 text-slate-700 hover:bg-white hover:border-orange-500 hover:shadow-xl'
                          } active:scale-95`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedGame === TutorMode.CULTURE_QUIZ && cultureGame && (
                  <div className="flex flex-col items-center space-y-8">
                    <div className={`${theme.isDark ? 'bg-emerald-900/20 border-emerald-900' : 'bg-purple-50 border-purple-100'} p-8 rounded-[2.5rem] border-2 text-center w-full transition-colors`}>
                      <p className={`text-2xl font-black ${theme.isDark ? 'text-white' : 'text-purple-900'} leading-tight mb-2 transition-colors`}>
                        {cultureGame.question}
                      </p>
                      <p className={`text-sm font-bold ${theme.isDark ? 'text-emerald-500/60' : 'text-purple-400'} italic transition-colors`}>
                        "{cultureGame.translation}"
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                      {cultureGame.options.map((option, idx) => (
                        <button 
                          key={idx} 
                          onClick={() => handleCultureOptionClick(option)} 
                          className={`py-6 px-6 rounded-[2rem] border-2 font-black text-lg transition-all ${
                            theme.isDark ? 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600 hover:border-emerald-400' : 'bg-slate-50 border-slate-100 text-slate-700 hover:bg-white hover:border-purple-500 hover:shadow-xl'
                          } active:scale-95`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {gameFeedback && (
                  <div className={`mt-10 p-6 ${theme.isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-100'} rounded-[2.5rem] border animate-in zoom-in transition-colors`}>
                    <p className={`text-center font-black ${theme.isDark ? 'text-white' : 'text-slate-800'} text-lg transition-colors`}>
                      {gameFeedback}
                    </p>
                    {isSuccess && (
                      <div className="mt-6 flex justify-center">
                        <button 
                          onClick={() => {
                            if (selectedGame === TutorMode.VOCAB_MATCH) initVocabGame();
                            if (selectedGame === TutorMode.SENTENCE_BUILDER) initSentenceGame();
                            if (selectedGame === TutorMode.LISTEN_REPEAT) initListenRepeatGame();
                            if (selectedGame === TutorMode.IDENTIFY_SOUND) initSoundIdentifyGame();
                            if (selectedGame === TutorMode.IMAGE_QUIZ) initImageQuizGame();
                            if (selectedGame === TutorMode.CULTURE_QUIZ) initCultureQuizGame();
                          }} 
                          className={`px-10 py-4 ${theme.isDark ? 'bg-emerald-400 text-slate-900' : 'bg-slate-900 text-white'} rounded-2xl font-black text-sm hover:scale-105 transition-all active:scale-95`}
                        >
                          Next Challenge →
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GamesHub;
