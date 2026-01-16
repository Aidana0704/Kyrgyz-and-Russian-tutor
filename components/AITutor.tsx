
import React, { useState, useRef, useEffect } from 'react';
import { Language, ChatMessage, Progress } from '../types';
import { getTutorResponse, generateSpeech, playRawAudio } from '../services/geminiService';

interface AITutorProps {
  progress: Progress;
  currentLanguage: Language;
  setCurrentLanguage: (lang: Language) => void;
  onProgressUpdate: (words: number) => void;
}

const AITutor: React.FC<AITutorProps> = ({ progress, currentLanguage, setCurrentLanguage, onProgressUpdate }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: `Hello! Салам! 👋 Ready to practice ${progress.currentGrade} level ${currentLanguage} speaking today?` }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!inputValue.trim()) return;
    const userMsg = inputValue;
    setInputValue('');
    setErrorStatus(null);
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsTyping(true);
    try {
      const history = messages.map(m => ({ role: m.role, parts: [{ text: m.text }] }));
      const responseText = await getTutorResponse(userMsg, currentLanguage, progress.currentGrade, history);
      setMessages(prev => [...prev, { role: 'model', text: responseText }]);
      onProgressUpdate(2);
    } catch (error: any) {
      const isQuotaError = error?.message?.includes('429') || error?.status === 429;
      const errorMsg = isQuotaError 
        ? "Altyn is taking a short nap (Rate limit reached). Let's try again in a minute! 🦊💤" 
        : "Oops, Altyn had a hiccup! Let's try again.";
      setErrorStatus(errorMsg);
      setMessages(prev => [...prev, { role: 'model', text: errorMsg }]);
    } finally { setIsTyping(false); }
  };

  const handleSpeak = async (text: string) => {
    setIsAudioLoading(true);
    setErrorStatus(null);
    try {
      const audioData = await generateSpeech(text, undefined, progress.currentGrade);
      if (audioData) await playRawAudio(audioData);
    } catch (e: any) { 
      console.error(e);
      if (e?.message?.includes('429')) {
        setErrorStatus("Altyn's voice is tired from talking! (Rate limit). Let's wait a moment before trying narration again. 🦊💤");
      } else {
        setErrorStatus("Could not play audio. Please check your connection.");
      }
    } finally { setIsAudioLoading(false); }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 h-[calc(100vh-140px)] flex flex-col">
      <header className="flex flex-col md:flex-row items-center justify-between mb-6 gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-yellow-400 rounded-3xl flex items-center justify-center text-3xl shadow-lg border-4 border-white" aria-hidden="true">
            🦊
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 font-montserrat tracking-tight">Altyn the Fox</h2>
            <div className="flex items-center gap-2">
              <span className="bg-orange-100 text-orange-600 px-2 py-0.5 rounded text-[10px] font-black uppercase">{progress.currentGrade}</span>
              <span 
                className={`w-1.5 h-1.5 rounded-full animate-pulse ${errorStatus ? 'bg-red-500' : 'bg-green-500'}`}
                role="status"
                aria-label={errorStatus ? "Connection Issue" : "Online"}
              ></span>
            </div>
          </div>
        </div>

        <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200" role="group" aria-label="Language selection">
          <button 
            onClick={() => setCurrentLanguage(Language.KYRGYZ)} 
            aria-pressed={currentLanguage === Language.KYRGYZ}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${currentLanguage === Language.KYRGYZ ? 'bg-white shadow-sm text-orange-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            🇰🇬 Kyrgyz
          </button>
          <button 
            onClick={() => setCurrentLanguage(Language.RUSSIAN)} 
            aria-pressed={currentLanguage === Language.RUSSIAN}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${currentLanguage === Language.RUSSIAN ? 'bg-white shadow-sm text-orange-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            🇷🇺 Russian
          </button>
        </div>
      </header>

      {errorStatus && (
        <div 
          className="mb-4 p-4 bg-red-50 border border-red-100 rounded-2xl text-xs font-bold text-red-600 animate-in slide-in-from-top-2"
          role="alert"
          aria-live="assertive"
        >
          {errorStatus}
        </div>
      )}

      <div 
        ref={scrollRef} 
        className="flex-1 overflow-y-auto space-y-6 mb-6 p-6 rounded-[2.5rem] bg-white border border-slate-100 shadow-inner custom-scrollbar"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2`}>
            <div className={`max-w-[80%] p-5 rounded-[2rem] text-sm font-bold shadow-sm relative ${msg.role === 'user' ? 'bg-orange-500 text-white rounded-tr-none shadow-orange-100' : 'bg-slate-50 text-slate-800 rounded-tl-none border border-slate-100'}`}>
              <p>{msg.text}</p>
              {msg.role === 'model' && (
                <button 
                  disabled={isAudioLoading} 
                  onClick={() => handleSpeak(msg.text)} 
                  aria-label="Listen to Altyn's message"
                  className="absolute -right-12 top-1/2 -translate-y-1/2 p-2 bg-white rounded-full shadow-md hover:scale-110 transition-all text-slate-400 hover:text-orange-500 disabled:opacity-50 border border-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
                >
                  {isAudioLoading ? (
                    <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" aria-hidden="true"></div>
                  ) : (
                    <span role="img" aria-label="Play Audio">🔊</span>
                  )}
                </button>
              )}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-slate-50 p-5 rounded-[2rem] rounded-tl-none border border-slate-100 flex gap-1.5 shadow-sm" aria-label="Altyn is thinking">
              <div className="w-2 h-2 bg-orange-300 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-orange-300 rounded-full animate-bounce [animation-delay:0.2s]"></div>
              <div className="w-2 h-2 bg-orange-300 rounded-full animate-bounce [animation-delay:0.4s]"></div>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-3 items-center bg-white p-2 rounded-[2rem] border-2 border-slate-100 shadow-xl focus-within:border-orange-200 transition-colors">
        <input 
          type="text" 
          value={inputValue} 
          onChange={(e) => setInputValue(e.target.value)} 
          onKeyDown={(e) => e.key === 'Enter' && handleSend()} 
          placeholder={`Talk to Altyn in ${currentLanguage}...`} 
          aria-label={`Message input for Altyn in ${currentLanguage}`}
          className="flex-1 px-6 py-4 focus:outline-none font-bold text-slate-700 text-lg placeholder:text-slate-300 bg-transparent"
        />
        <button 
          onClick={handleSend} 
          disabled={isTyping || !inputValue.trim()} 
          aria-label="Send message"
          className="bg-orange-500 text-white p-4 rounded-3xl hover:bg-orange-600 transition-all shadow-lg shadow-orange-100 active:scale-95 disabled:opacity-30 disabled:grayscale focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default AITutor;
