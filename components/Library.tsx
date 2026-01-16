
import React, { useState, useEffect } from 'react';
import { Progress, Language, Grade, Story, StoryPage } from '../types';
import { generateStory, generateStoryImage, generateSpeech, playRawAudio } from '../services/geminiService';
import confetti from 'canvas-confetti';

interface LibraryProps {
  progress: Progress;
  currentLanguage: Language;
  onProgressUpdate: (count: number) => void;
  onSaveStory: (story: Story) => void;
  onDeleteStory: (id: string) => void;
}

type Category = 'hero' | 'setting' | 'object' | 'plot';
type LibraryTab = 'discover' | 'my-stories';

const Library: React.FC<LibraryProps> = ({ progress, currentLanguage, onProgressUpdate, onSaveStory, onDeleteStory }) => {
  const [activeTab, setActiveTab] = useState<LibraryTab>('discover');
  const [activeStory, setActiveStory] = useState<Story | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [isLoadingText, setIsLoadingText] = useState(false);
  const [loadingImages, setLoadingImages] = useState<Record<number, boolean>>({});
  const [showTranslation, setShowTranslation] = useState(false);
  const [isNarrating, setIsNarrating] = useState(false);
  const [magicPrompt, setMagicPrompt] = useState('');
  
  // Workshop States
  const [workshopOpen, setWorkshopOpen] = useState(false);
  const [selectedHero, setSelectedHero] = useState('A brave fox');
  const [selectedSetting, setSelectedSetting] = useState('the snowy mountains');
  const [selectedObject, setSelectedObject] = useState('a magical komuz');
  const [selectedPlot, setSelectedPlot] = useState('helping a lost friend');

  // Custom Input States
  const [customInputs, setCustomInputs] = useState<Record<Category, string>>({
    hero: '', setting: '', object: '', plot: ''
  });
  const [customIcons, setCustomIcons] = useState<Record<Category, string>>({
    hero: '', setting: '', object: '', plot: ''
  });
  const [isGeneratingIcon, setIsGeneratingIcon] = useState<Record<Category, boolean>>({
    hero: false, setting: false, object: false, plot: false
  });
  const [showInputFor, setShowInputFor] = useState<Category | null>(null);

  const heritageCollection = [
    { id: 'h1', title: currentLanguage === Language.KYRGYZ ? 'Ак Мөңгү' : 'Белый Снег', icon: '🏔️', color: 'from-blue-500 to-indigo-700', prompt: 'A kind mountain spirit in the high snowy peaks of Tien Shan.' },
    { id: 'h2', title: currentLanguage === Language.KYRGYZ ? 'Алтын Түлкү' : 'Золотая Лиса', icon: '🦊', color: 'from-orange-400 to-red-600', prompt: 'A clever golden fox helping a shepherd across the steppe.' },
    { id: 'h3', title: currentLanguage === Language.KYRGYZ ? 'Жети ата' : 'Семь дедов', icon: '🌳', color: 'from-emerald-500 to-teal-700', prompt: 'The importance of knowing your seven ancestors.' },
    { id: 'h4', title: currentLanguage === Language.KYRGYZ ? 'Ай жана Күн' : 'Луна и Солнце', icon: '🌙', color: 'from-purple-600 to-indigo-900', prompt: 'Why the sun and moon chase each other across the sky.' }
  ];

  const workshopOptions = {
    heroes: [
      { id: 'fox', label: 'Brave Fox', icon: '🦊' },
      { id: 'dragon', label: 'Small Dragon', icon: '🐲' },
      { id: 'child', label: 'Hero Child', icon: '🧒' },
      { id: 'horse', label: 'Winged Horse', icon: '🐎' },
    ],
    settings: [
      { id: 'mountains', label: 'High Mountains', icon: '🏔️' },
      { id: 'space', label: 'Magic Space', icon: '🌌' },
      { id: 'forest', label: 'Ancient Forest', icon: '🌳' },
      { id: 'village', label: 'Tiny Village', icon: '🏡' },
    ],
    objects: [
      { id: 'komuz', label: 'Magic Komuz', icon: '🎵' },
      { id: 'matryoshka', label: 'Nesting Doll', icon: '🎨' },
      { id: 'star', label: 'Falling Star', icon: '⭐' },
      { id: 'bread', label: 'Warm Lepeshka', icon: '🥯' },
    ],
    plots: [
      { id: 'help', label: 'Helping Friends', icon: '🤝' },
      { id: 'discovery', label: 'Finding Treasure', icon: '💎' },
      { id: 'travel', label: 'Epic Journey', icon: '⛵' },
      { id: 'learn', label: 'Learning Magic', icon: '📖' },
    ]
  };

  const handleStartStory = async (promptText: string) => {
    if (isLoadingText) return;
    setIsLoadingText(true);
    setWorkshopOpen(false);
    setActiveStory(null);
    setCurrentPage(0);
    setLoadingImages({});
    
    try {
      const story = await generateStory(currentLanguage, progress.currentGrade, promptText);
      setActiveStory(story);
      setIsLoadingText(false); 
      if (story.pages && story.pages.length > 0) {
        triggerImageGeneration(story, -1);
        triggerImageGeneration(story, 0); 
      }
    } catch (e) {
      console.error("Story generation failed:", e);
      setIsLoadingText(false);
    }
  };

  const handleOpenSavedStory = (story: Story) => {
    setActiveStory(story);
    setCurrentPage(0);
    setLoadingImages({});
    setShowTranslation(false);
    if (!story.coverImage) triggerImageGeneration(story, -1);
    story.pages.forEach((p, idx) => {
      if (!p.imageUrl) triggerImageGeneration(story, idx);
    });
  };

  const triggerImageGeneration = async (story: Story, pageIdx: number) => {
    if (!story || !story.pages) return;
    if (pageIdx !== -1 && (!story.pages[pageIdx] || story.pages[pageIdx].imageUrl)) return;
    if (pageIdx === -1 && story.coverImage) return;

    setLoadingImages(prev => ({ ...prev, [pageIdx]: true }));
    try {
      const prompt = pageIdx === -1 
        ? `A beautiful storybook cover with title "${story.title}". Cinematic whimsical 3D style.`
        : story.pages[pageIdx].imagePrompt || `Scene from ${story.title}`;
      const url = await generateStoryImage(prompt);
      setActiveStory(curr => {
        if (!curr || curr.id !== story.id) return curr;
        const up = { ...curr };
        if (pageIdx === -1) up.coverImage = url;
        else if (up.pages && up.pages[pageIdx]) up.pages[pageIdx].imageUrl = url;
        return up;
      });
    } catch (e) { 
      console.error("Image generation failed:", e); 
    } finally { 
      setLoadingImages(prev => ({ ...prev, [pageIdx]: false })); 
    }
  };

  const handleGenerateCustomIcon = async (category: Category) => {
    const text = customInputs[category];
    if (!text.trim()) return;
    
    setIsGeneratingIcon(prev => ({ ...prev, [category]: true }));
    try {
      const prompt = `A centered, isolated 3D isometric icon of ${text}. Whimsical render, colorful, soft lighting, white background.`;
      const url = await generateStoryImage(prompt);
      setCustomIcons(prev => ({ ...prev, [category]: url }));
      
      if (category === 'hero') setSelectedHero(text);
      if (category === 'setting') setSelectedSetting(text);
      if (category === 'object') setSelectedObject(text);
      if (category === 'plot') setSelectedPlot(text);
      
      setShowInputFor(null);
    } catch (e) {
      console.error("Icon generation failed:", e);
    } finally {
      setIsGeneratingIcon(prev => ({ ...prev, [category]: false }));
    }
  };

  const handleNextPage = () => {
    if (!activeStory || !activeStory.pages) return;
    const nextIdx = currentPage + 1;
    if (nextIdx < activeStory.pages.length) {
      setCurrentPage(nextIdx);
      triggerImageGeneration(activeStory, nextIdx);
      if (nextIdx + 1 < activeStory.pages.length) triggerImageGeneration(activeStory, nextIdx + 1);
    } else {
      confetti({ particleCount: 150, spread: 60 });
      onProgressUpdate(30);
      setActiveStory(null);
    }
  };

  const handleNarrate = async () => {
    if (!activeStory || !activeStory.pages || !activeStory.pages[currentPage] || isNarrating) return;
    setIsNarrating(true);
    try {
      const audio = await generateSpeech(activeStory.pages[currentPage].text, undefined, progress.currentGrade);
      if (audio) await playRawAudio(audio);
    } catch (e) { 
      console.error("Narration failed:", e); 
    } finally { 
      setIsNarrating(false); 
    }
  };

  const isCurrentStorySaved = activeStory ? progress.savedStories?.some(s => s.id === activeStory.id) : false;

  const renderWorkshopCategory = (category: Category, title: string, options: {id: string, label: string, icon: string}[], colorClass: string, selection: string, setSelection: (v: string) => void) => {
    return (
      <div className="space-y-4">
        <h4 className={`text-[10px] font-black uppercase text-center py-2 rounded-full tracking-widest ${colorClass}`}>
          {title}
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-2 gap-2">
          {options.map(opt => (
            <button key={opt.id} onClick={() => setSelection(opt.label)} className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-1.5 ${selection === opt.label ? 'border-orange-500 bg-orange-50 scale-105 shadow-md' : 'border-slate-50 bg-slate-50/50 hover:border-slate-200'}`}>
              <span className="text-2xl">{opt.icon}</span>
              <span className="text-[9px] font-black uppercase text-slate-600">{opt.label}</span>
            </button>
          ))}
          
          <button 
            onClick={() => setShowInputFor(category)}
            className={`p-4 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center gap-1.5 ${selection === customInputs[category] && customInputs[category] !== '' ? 'border-orange-500 bg-orange-50' : 'border-slate-200 bg-slate-50/30 hover:bg-slate-50'}`}
          >
            {isGeneratingIcon[category] ? (
              <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
            ) : customIcons[category] ? (
              <img src={customIcons[category]} className="w-8 h-8 object-cover rounded-lg" alt="Custom" />
            ) : (
              <span className="text-2xl">➕</span>
            )}
            <span className="text-[9px] font-black uppercase text-slate-400">
              {customInputs[category] ? customInputs[category] : 'Custom'}
            </span>
          </button>
        </div>

        {showInputFor === category && (
          <div className="p-4 bg-slate-900 rounded-3xl animate-in slide-in-from-top-2">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">Describe your {category}:</p>
            <div className="flex gap-2">
              <input 
                type="text" 
                className="flex-1 bg-slate-800 border-none rounded-xl px-4 py-2 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-orange-500"
                placeholder={`e.g. A flying pancake`}
                value={customInputs[category]}
                onChange={(e) => setCustomInputs(prev => ({...prev, [category]: e.target.value}))}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerateCustomIcon(category)}
              />
              <button 
                onClick={() => handleGenerateCustomIcon(category)}
                disabled={!customInputs[category].trim() || isGeneratingIcon[category]}
                className="bg-orange-500 text-white p-2 rounded-xl text-xs font-black shadow-lg hover:bg-orange-600 disabled:opacity-50"
              >
                Draw 🎨
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24 overflow-x-hidden">
      {/* Top Header & Tab Navigation */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-10 md:pt-16">
        <div className="flex flex-col md:flex-row justify-between items-center md:items-end gap-6 md:gap-8 mb-10 md:mb-12 text-center md:text-left">
          <div>
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 font-montserrat tracking-tight leading-none mb-3 md:mb-4">
              {activeTab === 'discover' ? 'Story Library' : 'My Bookcase'}
            </h1>
            <p className="text-slate-500 font-bold text-sm md:text-lg max-w-xl">
              {activeTab === 'discover' 
                ? 'Create custom illustrated adventures or explore heritage classics.'
                : 'Revisit the magic tales you created with Altyn.'}
            </p>
          </div>
          <div className="flex bg-slate-100 p-1 rounded-3xl border-2 border-slate-200 w-full md:w-auto">
            <button 
              onClick={() => setActiveTab('discover')}
              className={`flex-1 md:flex-none px-4 md:px-8 py-2 md:py-3 rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeTab === 'discover' ? 'bg-white shadow-xl text-orange-500' : 'text-slate-400 hover:text-slate-600'}`}
            >
              ✨ Discover
            </button>
            <button 
              onClick={() => setActiveTab('my-stories')}
              className={`flex-1 md:flex-none px-4 md:px-8 py-2 md:py-3 rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeTab === 'my-stories' ? 'bg-white shadow-xl text-orange-500' : 'text-slate-400 hover:text-slate-600'}`}
            >
              📚 My Stories
            </button>
          </div>
        </div>
      </div>

      {!activeStory ? (
        <div className="max-w-7xl mx-auto px-4 md:px-6 animate-in fade-in duration-500">
          {activeTab === 'discover' ? (
            <div className="space-y-16 md:space-y-24">
              {/* Creator Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 items-center bg-white p-6 md:p-12 rounded-[2.5rem] md:rounded-[4rem] shadow-sm border border-slate-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 md:w-64 h-32 md:h-64 bg-orange-100 rounded-full -mr-16 md:-mr-32 -mt-16 md:-mt-32 blur-3xl opacity-30"></div>
                <div className="relative z-10">
                  <div className="inline-flex items-center gap-2 px-3 md:px-4 py-1.5 bg-orange-100 text-orange-600 rounded-full text-[8px] md:text-[10px] font-black uppercase tracking-widest mb-4 md:mb-6">
                    ✨ AI Story Architect
                  </div>
                  <h2 className="text-2xl md:text-4xl font-black text-slate-900 mb-4 md:mb-6 leading-tight">Build your own <span className="text-orange-500 underline decoration-orange-200">legend.</span></h2>
                  <p className="text-slate-500 font-bold text-sm md:text-base mb-6 md:mb-10 leading-relaxed">
                    Use our workshop to choose your hero, or use the Magic Quill to describe a dream.
                  </p>
                  <div className="flex flex-col gap-4">
                    <button 
                      onClick={() => setWorkshopOpen(true)}
                      className="w-full px-6 md:px-10 py-4 md:py-5 bg-slate-900 text-white rounded-[1.5rem] md:rounded-[2rem] font-black shadow-xl hover:bg-orange-500 transition-all flex items-center justify-center gap-3 active:scale-95"
                    >
                      🪄 Open Workshop
                    </button>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="e.g. A space fox" 
                        className="flex-1 bg-slate-50 border-2 border-slate-100 rounded-[1.5rem] md:rounded-[2rem] px-4 md:px-6 py-3 md:py-4 font-bold text-xs md:text-sm outline-none focus:border-orange-300 transition-all"
                        value={magicPrompt}
                        onChange={(e) => setMagicPrompt(e.target.value)}
                      />
                      <button 
                        onClick={() => handleStartStory(magicPrompt)}
                        disabled={isLoadingText || !magicPrompt.trim()}
                        className="p-4 md:p-5 bg-orange-500 text-white rounded-full shadow-lg hover:bg-orange-600 disabled:opacity-50 transition-all"
                      >
                        ✨
                      </button>
                    </div>
                  </div>
                </div>
                <div className="relative hidden lg:block">
                  <div className="bg-slate-50 rounded-[3rem] aspect-square flex items-center justify-center text-9xl shadow-inner border border-slate-100 animate-pulse">
                    🎨
                  </div>
                  <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-yellow-400 rounded-[2.5rem] shadow-xl flex items-center justify-center text-4xl animate-bounce">
                    🦊
                  </div>
                </div>
              </div>

              {/* Heritage Collection */}
              <div className="space-y-8 md:space-y-12">
                <div className="flex items-center gap-4">
                  <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Heritage Classics</h2>
                  <div className="flex-1 h-px bg-slate-200"></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
                  {heritageCollection.map((book) => (
                    <button
                      key={book.id}
                      onClick={() => handleStartStory(book.prompt)}
                      disabled={isLoadingText}
                      className="group flex flex-col items-center perspective-1000"
                    >
                      <div className={`relative w-48 md:w-64 h-64 md:h-80 rounded-r-3xl rounded-l-md shadow-2xl transition-all duration-500 sm:group-hover:rotate-y-[-25deg] sm:group-hover:scale-105 bg-gradient-to-br ${book.color} overflow-hidden border-r-4 border-white/10`}>
                        <div className="absolute left-0 top-0 w-6 md:w-8 h-full bg-black/10 border-r border-white/5"></div>
                        <div className="p-6 md:p-10 h-full flex flex-col items-center justify-between text-white text-center">
                          <div className="text-4xl md:text-6xl group-hover:scale-110 transition-transform">{book.icon}</div>
                          <h4 className="text-xl md:text-2xl font-black font-montserrat leading-tight line-clamp-2">{book.title}</h4>
                          <div className="text-[8px] md:text-[10px] font-black uppercase opacity-60 tracking-widest">Heritage Tale</div>
                        </div>
                      </div>
                      <span className="mt-4 md:mt-6 px-6 md:px-8 py-2 bg-white rounded-full text-[8px] md:text-[10px] font-black text-slate-400 group-hover:text-orange-500 border border-slate-100 transition-colors shadow-sm uppercase">
                        Read Now →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* My Stories Tab */
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
              {progress.savedStories && progress.savedStories.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 md:gap-12">
                  {progress.savedStories.map((story) => (
                    <div key={story.id} className="group relative">
                      <button
                        onClick={() => handleOpenSavedStory(story)}
                        className="w-full flex flex-col items-center perspective-1000"
                      >
                        <div className={`relative w-full aspect-[3/4] rounded-r-[2rem] md:rounded-r-[2.5rem] rounded-l-md shadow-2xl transition-all duration-500 sm:group-hover:rotate-y-[-20deg] sm:group-hover:scale-105 bg-slate-900 overflow-hidden border-r-4 border-white/10`}>
                          {story.coverImage ? (
                            <img src={story.coverImage} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" alt={story.title} />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-6xl">📔</div>
                          )}
                          <div className="absolute inset-0 p-6 md:p-8 flex flex-col justify-end bg-gradient-to-t from-black/90 via-black/40 to-transparent">
                            <p className="text-[8px] font-black text-orange-400 uppercase tracking-widest mb-1">{story.language}</p>
                            <h4 className="text-lg md:text-xl font-black text-white font-montserrat leading-tight line-clamp-2">{story.title}</h4>
                            <p className="text-[8px] md:text-[10px] text-white/40 font-bold mt-2">Saved on {story.dateCreated}</p>
                          </div>
                        </div>
                      </button>
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Delete this magic tale?')) onDeleteStory(story.id);
                        }}
                        className="absolute -top-2 -right-2 w-8 md:w-10 h-8 md:h-10 bg-white rounded-full shadow-xl flex items-center justify-center text-slate-300 hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100 transition-all border border-slate-100 z-10"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-20 md:py-40 text-center bg-white rounded-[2.5rem] md:rounded-[4rem] border-2 border-dashed border-slate-200">
                  <div className="text-5xl md:text-7xl mb-6">📔📭</div>
                  <h3 className="text-xl md:text-2xl font-black text-slate-800 mb-2">Your bookcase is empty!</h3>
                  <p className="text-slate-400 font-bold text-sm mb-8">Go to Discover to weave your first story.</p>
                  <button 
                    onClick={() => setActiveTab('discover')}
                    className="px-8 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] md:text-xs uppercase tracking-widest hover:bg-orange-500 transition-all"
                  >
                    Start Creating →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Immersive Reader View */
        <div className="fixed inset-0 z-[60] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-2 md:p-4 lg:p-8 animate-in fade-in zoom-in duration-300">
          <div className="w-full max-w-7xl h-full md:h-[90vh] bg-[#fdfaf5] rounded-[2rem] md:rounded-[4rem] shadow-2xl flex flex-col overflow-hidden relative border-[6px] md:border-[12px] border-slate-900">
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}></div>

            <div className="h-16 md:h-20 px-6 md:px-12 flex items-center justify-between bg-white/50 border-b border-slate-200 z-20 shrink-0">
              <div className="flex items-center gap-3 md:gap-4 overflow-hidden">
                <span className="text-2xl md:text-3xl shrink-0">📖</span>
                <div className="truncate">
                  <h3 className="text-sm md:text-xl font-black text-slate-800 font-montserrat truncate">{activeStory.title}</h3>
                  <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest">Page {currentPage + 1} of {activeStory.pages?.length || 0}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 md:gap-3 shrink-0">
                {!isCurrentStorySaved && (
                  <button 
                    onClick={() => onSaveStory(activeStory)}
                    className="hidden sm:block px-4 md:px-6 py-2 md:py-2.5 bg-orange-100 text-orange-600 rounded-full text-[8px] md:text-[10px] font-black uppercase tracking-widest hover:bg-orange-500 hover:text-white transition-all shadow-sm"
                  >
                    ⭐ Save
                  </button>
                )}
                <button 
                  onClick={() => setActiveStory(null)} 
                  className="w-10 md:w-12 h-10 md:h-12 flex items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all font-black"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex-1 flex flex-col lg:flex-row relative overflow-hidden">
              <div className="hidden lg:block absolute left-1/2 top-0 w-px h-full bg-slate-300/30 z-10 shadow-sm"></div>

              {/* Illustration Side */}
              <div className="flex-[0.4] lg:flex-1 p-4 md:p-8 lg:p-12 flex items-center justify-center relative bg-slate-100/30">
                <div className="w-full h-full max-h-[300px] md:max-h-[600px] rounded-[1.5rem] md:rounded-[3rem] bg-slate-200 overflow-hidden shadow-xl border-2 md:border-4 border-white relative">
                  {loadingImages[currentPage] ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-50/90">
                      <div className="w-10 md:w-16 h-10 md:h-16 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin"></div>
                      <p className="text-[10px] md:text-xs font-black text-orange-500 uppercase tracking-widest">Painting...</p>
                    </div>
                  ) : activeStory.pages?.[currentPage]?.imageUrl ? (
                    <img src={activeStory.pages[currentPage].imageUrl} className="w-full h-full object-cover animate-in fade-in duration-1000" alt="Scene" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 gap-2 md:gap-4">
                      <div className="text-4xl md:text-8xl animate-pulse">🎨</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Text Side */}
              <div className="flex-[0.6] lg:flex-1 p-6 md:p-10 lg:p-16 flex flex-col justify-center relative z-10 overflow-y-auto custom-scrollbar">
                <div className="max-w-xl mx-auto lg:mx-0">
                  <div className="min-h-[120px] md:min-h-[240px] flex items-center">
                    <p className={`text-xl md:text-3xl font-black text-slate-800 leading-snug md:leading-[1.6] mb-6 md:mb-10 font-serif italic transition-all duration-500 ${isNarrating ? 'scale-[1.01] text-orange-600' : ''}`}>
                      {activeStory.pages?.[currentPage]?.text || "Loading story..."}
                    </p>
                  </div>
                  
                  {showTranslation && activeStory.pages?.[currentPage] && (
                    <div className="p-4 md:p-8 bg-orange-50/80 rounded-[1.5rem] md:rounded-3xl border border-orange-100 mb-6 md:mb-10 animate-in slide-in-from-top-4">
                      <p className="text-sm md:text-lg font-bold text-orange-700 leading-relaxed italic">
                        {activeStory.pages[currentPage].translation}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 justify-center lg:justify-start">
                    <button onClick={handleNarrate} className={`h-12 md:h-16 px-6 md:px-8 rounded-xl md:rounded-2xl flex items-center gap-2 md:gap-3 font-black text-[10px] md:text-sm transition-all shadow-lg ${isNarrating ? 'bg-orange-500 text-white animate-pulse' : 'bg-white border-2 border-slate-100 text-slate-600 hover:border-orange-400'}`}>
                      {isNarrating ? '🔊 Narrating...' : '🔊 Read Aloud'}
                    </button>
                    <button onClick={() => setShowTranslation(!showTranslation)} className={`h-12 md:h-16 px-6 md:px-8 rounded-xl md:rounded-2xl font-black text-[10px] md:text-sm transition-all ${showTranslation ? 'bg-slate-900 text-white shadow-xl' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                      {showTranslation ? 'Hide Meanings' : '🇺🇸 Translate'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Reader Bottom Nav */}
            <div className="h-20 md:h-24 px-4 md:px-12 flex items-center justify-between bg-white/40 border-t border-slate-200/50 backdrop-blur-sm shrink-0">
              <button 
                onClick={() => currentPage > 0 && setCurrentPage(currentPage - 1)} 
                disabled={currentPage === 0} 
                className="px-4 md:px-10 py-3 rounded-2xl font-black text-[10px] md:text-sm text-slate-400 hover:text-slate-900 disabled:opacity-20 transition-all"
              >
                ← <span className="hidden sm:inline">Previous</span>
              </button>
              
              <div className="flex gap-2 md:gap-3">
                {activeStory.pages?.map((_, i) => (
                  <div key={i} className={`h-1.5 md:h-2 rounded-full transition-all duration-500 ${i === currentPage ? 'w-8 md:w-12 bg-orange-500' : 'w-2 md:w-3 bg-slate-300'}`}></div>
                ))}
              </div>

              <button 
                onClick={handleNextPage} 
                className="px-6 md:px-12 py-3 md:py-5 bg-orange-500 text-white rounded-[1.5rem] md:rounded-[2rem] font-black text-[10px] md:text-sm shadow-xl shadow-orange-500/20 hover:bg-orange-600 hover:-translate-y-1 transition-all active:scale-95"
              >
                {activeStory.pages && currentPage + 1 === activeStory.pages.length ? 'FINISH 🏁' : 'NEXT →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workshop Modal */}
      {workshopOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 md:p-4 animate-in fade-in duration-300 overflow-y-auto">
          <div className="w-full max-w-5xl bg-white rounded-[2rem] md:rounded-[4rem] shadow-2xl p-6 md:p-12 relative overflow-hidden my-auto max-h-[95vh] overflow-y-auto custom-scrollbar">
            <div className="absolute top-0 left-0 w-full h-2 md:h-3 bg-gradient-to-r from-orange-500 via-indigo-500 to-emerald-500"></div>
            <button onClick={() => setWorkshopOpen(false)} className="absolute top-4 md:top-6 right-6 md:right-8 text-slate-300 hover:text-slate-900 transition-colors font-black text-[10px] uppercase tracking-widest">✕ Close</button>
            
            <div className="text-center mb-6 md:mb-12">
              <h2 className="text-2xl md:text-4xl font-black text-slate-900 mb-2 font-montserrat">Story Workshop</h2>
              <p className="text-slate-400 font-bold uppercase text-[8px] md:text-[10px] tracking-[0.2em]">Build a custom adventure</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8 mb-8 md:mb-12">
              {renderWorkshopCategory('hero', '1. Hero', workshopOptions.heroes, 'bg-indigo-50 text-indigo-500', selectedHero, setSelectedHero)}
              {renderWorkshopCategory('setting', '2. Setting', workshopOptions.settings, 'bg-orange-50 text-orange-500', selectedSetting, setSelectedSetting)}
              {renderWorkshopCategory('object', '3. Object', workshopOptions.objects, 'bg-emerald-50 text-emerald-500', selectedObject, setSelectedObject)}
              {renderWorkshopCategory('plot', '4. Plot', workshopOptions.plots, 'bg-rose-50 text-rose-500', selectedPlot, setSelectedPlot)}
            </div>

            <div className="flex flex-col items-center gap-6 md:gap-8 border-t border-slate-100 pt-8 md:pt-10">
              <div className="text-center px-4">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2">Story Blueprint</p>
                <p className="text-base md:text-2xl font-bold text-slate-700 italic max-w-2xl leading-relaxed">
                  "Adventure about <span className="text-indigo-600 font-black decoration-indigo-200 underline">a {selectedHero}</span> in <span className="text-orange-600 font-black decoration-orange-200 underline">{selectedSetting}</span>, with <span className="text-emerald-600 font-black decoration-emerald-200 underline">{selectedObject}</span> for <span className="text-rose-600 font-black decoration-rose-200 underline">{selectedPlot}</span>."
                </p>
              </div>
              <button 
                onClick={() => handleStartStory(`A story about ${selectedHero} in ${selectedSetting} using ${selectedObject} for ${selectedPlot}.`)}
                className="w-full md:w-auto px-12 md:px-16 py-4 md:py-6 bg-slate-900 text-white rounded-[1.5rem] md:rounded-[2.5rem] font-black text-base md:text-lg shadow-2xl hover:bg-orange-500 transition-all transform active:scale-95"
              >
                📖 Weave Tale
              </button>
            </div>
          </div>
        </div>
      )}

      {isLoadingText && (
        <div className="fixed inset-0 z-[120] bg-white flex flex-col items-center justify-center p-8 md:p-10 animate-in fade-in">
          <div className="w-16 md:w-24 h-16 md:h-24 bg-orange-500 rounded-[2rem] flex items-center justify-center text-3xl md:text-5xl shadow-2xl animate-bounce mb-8">🪄</div>
          <h3 className="text-xl md:text-3xl font-black text-slate-900 mb-2 font-montserrat text-center">Weaving a Detailed Tale...</h3>
          <p className="text-slate-400 font-bold text-center text-sm md:text-base max-w-sm mb-8 md:mb-12 italic">"One moment! Altyn is spinning your choices into a rich story!"</p>
          <div className="w-48 md:w-64 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-orange-500 via-indigo-500 to-emerald-500 animate-loading-bar-turbo"></div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes loading-bar-turbo {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        .animate-loading-bar-turbo {
          animation: loading-bar-turbo 3s ease-in-out infinite;
        }
        .perspective-1000 { perspective: 1000px; }
        .rotate-y-[-25deg] { transform: rotateY(-25deg); }
        .rotate-y-[-20deg] { transform: rotateY(-20deg); }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};

export default Library;
