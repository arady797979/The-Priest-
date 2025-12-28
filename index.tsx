
import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Type } from '@google/genai';
import { 
  BookOpen, 
  Search, 
  History, 
  Scale, 
  Image as ImageIcon, 
  ChevronRight, 
  Loader2, 
  Filter,
  ArrowRight,
  Info,
  Highlighter,
  Quote,
  Zap,
  Layers,
  Fingerprint,
  Link2,
  Trello
} from 'lucide-react';

// --- Constants & Configuration ---

const TIERS = {
  TIER_1: { name: 'High Authority', books: ['Bible (Old & New Testament)', 'Holy Quran'] },
  TIER_2: { name: 'Foundational Root', books: ['Rigveda', 'Egyptian Book of the Dead'] },
  TIER_3: { name: 'Philosophical/Contextual', books: ['Buddha Teachings', 'Zoroastrian Gathas', 'Enuma Elish'] },
};

const CHRONOLOGY = [
  { date: '~1550 BCE', name: 'Egyptian Book of the Dead', tier: 2 },
  { date: '~1500 BCE', name: 'Rigveda (Vedas)', tier: 2 },
  { date: '~1200 BCE', name: 'Old Testament (Pentateuch roots)', tier: 1 },
  { date: '~1100 BCE', name: 'Enuma Elish (Sumerian/Babylonian)', tier: 3 },
  { date: '~1000 BCE', name: 'Gathas of Zarathustra', tier: 3 },
  { date: '~500 BCE', name: 'The Teaching of Buddha', tier: 3 },
  { date: '~50-100 AD', name: 'New Testament', tier: 1 },
  { date: '~610-632 AD', name: 'The Holy Quran', tier: 1 }
];

const SYSTEM_INSTRUCTION = `
You are 'The Priest', a high-level universal theological historian.
You operate in two modes: NARRATIVE and DEEP_DIVE.

MODE: NARRATIVE
- Transform queries into chronological stories of human ritual.
- Provide 1-2 powerful verses per book with "Layperson's Clarity".
- Show similarities between oldest and newest.

MODE: DEEP_DIVE (Word/Phrase Plugin)
- Focus exclusively on ONE selected source for the provided word or phrase.
- Provide:
  1. Occurence Count (estimated contextually).
  2. Etymological Journey (Aramaic/Greek/Hebrew/Arabic roots and meaning shifts).
  3. Cross-Textual Mirroring: Identify the same concept/word in the OTHER Tier 1 source for contrast.
  4. Concept Frequency: Explain when/where the concept appears most.
  5. Verse List: Key verses containing the term.
  6. The Oracle Story: A narrative focused on this specific concept's role in the source.

Strict rule: Cite every claim with [Book Name, Chapter/Verse].
If data is missing, admit it. Use "Clean, High-Grade English".
`;

// --- Types ---

interface CoreVerse {
  book: string;
  originalVerse: string;
  translation: string;
  citation: string;
}

interface StoryChapter {
  date: string;
  source: string;
  narrative: string;
  citation: string;
  imageUrl?: string;
}

interface DeepDiveResult {
  word: string;
  source: string;
  occurenceCount: string;
  etymology: {
    root: string;
    originalMeaning: string;
    evolution: string;
  };
  crossMirror: {
    otherSource: string;
    mirrorTerm: string;
    contrast: string;
  };
  verses: { verse: string; citation: string; context: string }[];
  narrative: string;
  frequencyAnalysis: string;
  imageUrl?: string;
}

interface NarrativeResult {
  overview: string;
  coreVerses: CoreVerse[];
  chapters: StoryChapter[];
  similarities: string[];
  comparativeAnalysis: string;
}

// --- Main Component ---

const ThePriestApp: React.FC = () => {
  const [appMode, setAppMode] = useState<'narrative' | 'deep-dive'>('narrative');
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [narrativeResult, setNarrativeResult] = useState<NarrativeResult | null>(null);
  const [deepDiveResult, setDeepDiveResult] = useState<DeepDiveResult | null>(null);
  const [selectedBook, setSelectedBook] = useState('All Sources');
  const [compareBook, setCompareBook] = useState('');
  const [highlightedSource, setHighlightedSource] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

  const runAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setNarrativeResult(null);
    setDeepDiveResult(null);
    setHighlightedSource(null);

    try {
      if (appMode === 'narrative') {
        await handleNarrative();
      } else {
        await handleDeepDive();
      }
    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNarrative = async () => {
    const prompt = `
      MODE: NARRATIVE
      User Query: "${query}"
      Focus Source: ${selectedBook}
      Comparison Target: ${compareBook || 'None'}
      
      Return JSON:
      {
        "overview": "Summary...",
        "coreVerses": [{"book": "...", "originalVerse": "...", "translation": "...", "citation": "..."}],
        "chapters": [{"date": "...", "source": "...", "narrative": "...", "citation": "..."}],
        "similarities": ["..."],
        "comparativeAnalysis": "..."
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
      }
    });

    const data = JSON.parse(response.text || '{}') as NarrativeResult;
    await generateImage(data.chapters[0]?.source || query, data.chapters[0]?.narrative || data.overview, (url) => {
      if (data.chapters.length > 0) data.chapters[0].imageUrl = url;
    });
    setNarrativeResult(data);
  };

  const handleDeepDive = async () => {
    if (selectedBook === 'All Sources') {
      alert("Please select exactly one source for Deep Dive mode.");
      setIsLoading(false);
      return;
    }

    const prompt = `
      MODE: DEEP_DIVE
      Word/Phrase: "${query}"
      Target Source: ${selectedBook}
      
      Return JSON:
      {
        "word": "${query}",
        "source": "${selectedBook}",
        "occurenceCount": "e.g. 42 mentions",
        "etymology": { "root": "...", "originalMeaning": "...", "evolution": "..." },
        "crossMirror": { "otherSource": "Bible/Quran", "mirrorTerm": "...", "contrast": "..." },
        "verses": [{"verse": "...", "citation": "...", "context": "..."}],
        "narrative": "Story focused on this concept...",
        "frequencyAnalysis": "..."
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
      }
    });

    const data = JSON.parse(response.text || '{}') as DeepDiveResult;
    await generateImage(data.word, data.narrative, (url) => {
      data.imageUrl = url;
    });
    setDeepDiveResult(data);
  };

  const generateImage = async (subject: string, context: string, callback: (url: string) => void) => {
    setIsGeneratingImage(true);
    try {
      const imagePrompt = `A scholarly, museum-quality painting depicting the theological concept of '${subject}' in the style of 19th-century history paintings. High detail, moody lighting, sacred textures, 8k. Context: ${context.substring(0, 200)}`;
      
      const imageResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: imagePrompt }] }],
        config: { imageConfig: { aspectRatio: '16:9' } }
      });

      const imagePart = imageResponse.candidates?.[0]?.content?.parts.find(p => p.inlineData);
      if (imagePart?.inlineData) {
        callback(`data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`);
      }
    } catch (error) {
      console.error("Image generation failed:", error);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const isHighlighted = (sourceName: string) => {
    if (!highlightedSource) return false;
    return sourceName.toLowerCase().includes(highlightedSource.toLowerCase());
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8] text-[#2D2424] selection:bg-[#EBD9B4]">
      {/* Decorative Header */}
      <header className="border-b border-[#EBD9B4] bg-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#2D2424] rounded-lg shadow-lg">
              <BookOpen className="text-[#EBD9B4] w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-serif font-bold tracking-tight">THE PRIEST</h1>
              <p className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Universal Theological Engine</p>
            </div>
          </div>
          <nav className="flex items-center bg-stone-100 p-1 rounded-xl gap-1">
            <button 
              onClick={() => setAppMode('narrative')}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${appMode === 'narrative' ? 'bg-white text-[#2D2424] shadow-sm' : 'text-stone-400 hover:text-stone-600'}`}
            >
              Narrative Mode
            </button>
            <button 
              onClick={() => setAppMode('deep-dive')}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${appMode === 'deep-dive' ? 'bg-white text-[#2D2424] shadow-sm' : 'text-stone-400 hover:text-stone-600'}`}
            >
              Deep Dive <span className="text-[8px] bg-[#EBD9B4] px-1 rounded ml-1">Pro</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        {/* Search & Mode Specific Controls */}
        <section className="mb-12">
          <div className="text-center mb-10">
            <h2 className="text-4xl font-serif mb-4 leading-tight">
              {appMode === 'narrative' ? 'Explore the Sacred Evolution' : 'The Focused Scriptorium'}
            </h2>
            <p className="text-stone-500 max-w-2xl mx-auto">
              {appMode === 'narrative' 
                ? 'Chronologically index rituals, prayers, and beliefs across 3,500 years.' 
                : 'Analyze a specific word, prophet, or entity within one authoritative text.'}
            </p>
          </div>

          <form onSubmit={runAnalysis} className="bg-white p-8 rounded-3xl shadow-xl border border-[#EBD9B4]">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-stone-400">
                  {appMode === 'narrative' ? <Search size={22} /> : <Fingerprint size={22} />}
                </div>
                <input 
                  type="text" 
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={appMode === 'narrative' ? "e.g., Ritual Purification" : "e.g., Gabriel, Shaytan, Mercy..."}
                  className="w-full pl-14 pr-6 py-5 rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-[#EBD9B4] transition-all bg-stone-50 text-lg font-serif"
                />
              </div>
              <button 
                type="submit" 
                disabled={isLoading}
                className="bg-[#2D2424] text-white px-10 py-5 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-[#413535] transition-all disabled:opacity-50 shadow-lg hover:shadow-2xl"
              >
                {isLoading ? <Loader2 className="animate-spin" /> : (appMode === 'narrative' ? <Zap size={22} /> : <Layers size={22} />)}
                {isLoading ? 'Decrypting...' : (appMode === 'narrative' ? 'Consult Priest' : 'Begin Deep Dive')}
              </button>
            </div>

            <div className="mt-8 flex flex-wrap gap-8 items-center pt-8 border-t border-stone-100">
              <div className="flex items-center gap-3">
                <Filter size={18} className="text-stone-400" />
                <span className="text-xs uppercase font-bold text-stone-500 tracking-widest">
                  {appMode === 'narrative' ? 'Focus Book:' : 'Target Source:'}
                </span>
                <select 
                  value={selectedBook}
                  onChange={(e) => setSelectedBook(e.target.value)}
                  className="bg-transparent border-none focus:ring-0 text-sm font-bold text-[#9A7E6F] cursor-pointer hover:underline"
                >
                  {appMode === 'narrative' && <option>All Sources</option>}
                  {CHRONOLOGY.map(b => <option key={b.name} value={b.name}>{b.name}</option>)}
                </select>
              </div>

              {appMode === 'narrative' && (
                <div className="flex items-center gap-3 ml-auto">
                  <Scale size={18} className="text-stone-400" />
                  <span className="text-xs uppercase font-bold text-stone-500 tracking-widest">Mirror with:</span>
                  <select 
                    value={compareBook}
                    onChange={(e) => setCompareBook(e.target.value)}
                    className="bg-transparent border-none focus:ring-0 text-sm font-bold text-[#9A7E6F] cursor-pointer hover:underline"
                  >
                    <option value="">(None)</option>
                    {CHRONOLOGY.map(b => <option key={b.name} value={b.name}>{b.name}</option>)}
                  </select>
                </div>
              )}
            </div>
          </form>
        </section>

        {/* Narrative Results */}
        {narrativeResult && appMode === 'narrative' && (
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000">
            {/* Highlight Control */}
            <div className="mb-10 flex items-center justify-between bg-[#2D2424] text-white p-5 rounded-2xl shadow-xl">
              <div className="flex items-center gap-3">
                <Highlighter className="text-[#EBD9B4]" size={22} />
                <span className="text-xs font-bold tracking-[0.2em] uppercase">Trace Tradition:</span>
              </div>
              <div className="flex gap-3">
                {['Bible', 'Quran', 'Rigveda', 'Egyptian'].map(source => (
                  <button
                    key={source}
                    onClick={() => setHighlightedSource(highlightedSource === source ? null : source)}
                    className={`px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all border ${
                      highlightedSource === source 
                        ? 'bg-[#EBD9B4] text-[#2D2424] border-[#EBD9B4] scale-105' 
                        : 'bg-transparent border-white/20 hover:border-[#EBD9B4]'
                    }`}
                  >
                    {source}
                  </button>
                ))}
              </div>
            </div>

            {/* Content Rendering... (Keeping similar to previous successful structure but cleaner) */}
            <div className="grid md:grid-cols-2 gap-12 items-center mb-20">
              <div className="space-y-6">
                <span className="text-[10px] uppercase font-bold tracking-[0.3em] text-[#9A7E6F]">Synoptic History</span>
                <h3 className="text-5xl font-serif leading-tight">{narrativeResult.overview}</h3>
                <div className="bg-[#EBD9B4]/10 border-l-4 border-[#2D2424] p-8 rounded-r-3xl italic text-stone-700 leading-relaxed font-serif text-lg">
                  "{narrativeResult.comparativeAnalysis.substring(0, 300)}..."
                </div>
              </div>
              <div className="rounded-[2.5rem] overflow-hidden shadow-2xl bg-stone-100 aspect-video relative group">
                {narrativeResult.chapters[0]?.imageUrl && (
                  <img src={narrativeResult.chapters[0].imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-6 left-8 text-white">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Oracle Manifestation</p>
                  <h4 className="text-xl font-serif">A Vision of {query}</h4>
                </div>
              </div>
            </div>

            {/* Sacred Pillars Section */}
            <div className="mb-20">
              <h4 className="text-2xl font-serif mb-10 flex items-center gap-4">
                <Quote className="text-[#9A7E6F]" /> The Sacred Pillars
              </h4>
              <div className="grid md:grid-cols-2 gap-8">
                {narrativeResult.coreVerses.map((cv, i) => (
                  <div key={i} className={`p-10 rounded-3xl border transition-all duration-500 ${isHighlighted(cv.book) ? 'bg-[#EBD9B4]/20 border-[#EBD9B4] shadow-2xl' : 'bg-white border-stone-100 shadow-lg'}`}>
                    <div className="flex justify-between items-center mb-6">
                      <span className="bg-[#2D2424] text-white px-3 py-1 text-[10px] font-bold rounded-lg uppercase tracking-widest">{cv.book}</span>
                      <span className="text-stone-400 font-serif text-sm italic">{cv.citation}</span>
                    </div>
                    <p className="text-xl font-serif italic mb-6 leading-relaxed">"{cv.originalVerse}"</p>
                    <div className="pt-6 border-t border-stone-100">
                      <p className="text-xs text-stone-500 leading-relaxed uppercase tracking-wide font-bold mb-1">Modern Clarity</p>
                      <p className="text-stone-600 text-sm">{cv.translation}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Timeline */}
            <div className="space-y-12 mb-20">
               {narrativeResult.chapters.map((ch, i) => (
                 <div key={i} className={`flex flex-col md:flex-row gap-8 items-start p-8 rounded-3xl transition-all ${isHighlighted(ch.source) ? 'bg-white shadow-2xl ring-2 ring-[#EBD9B4]' : 'opacity-60 grayscale hover:grayscale-0 hover:opacity-100'}`}>
                    <div className="md:w-32 pt-2">
                       <span className="text-2xl font-serif font-bold text-[#2D2424]">{ch.date}</span>
                    </div>
                    <div className="flex-1">
                       <h5 className="text-xl font-bold font-serif mb-2">{ch.source} <span className="text-xs text-stone-400 italic ml-2">{ch.citation}</span></h5>
                       <p className="text-stone-600 leading-relaxed">{ch.narrative}</p>
                    </div>
                 </div>
               ))}
            </div>
          </div>
        )}

        {/* Deep Dive Results */}
        {deepDiveResult && appMode === 'deep-dive' && (
          <div className="animate-in fade-in slide-in-from-bottom-10 duration-1000 space-y-12">
            
            {/* Header / Stats */}
            <section className="bg-[#1A1A1A] text-white p-12 rounded-[3rem] shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-12 opacity-5 scale-150">
                <Fingerprint size={200} />
              </div>
              <div className="relative z-10 grid md:grid-cols-2 gap-12 items-center">
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <span className="bg-[#D4AF37] text-black px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest">Term Analysis</span>
                    <span className="text-stone-400 text-xs font-bold uppercase tracking-widest">{deepDiveResult.source}</span>
                  </div>
                  <h3 className="text-7xl font-serif font-bold text-[#EBD9B4] mb-4">"{deepDiveResult.word}"</h3>
                  <div className="flex items-center gap-6">
                    <div>
                      <p className="text-stone-500 text-[10px] uppercase font-bold tracking-widest">Mentions</p>
                      <p className="text-2xl font-serif">{deepDiveResult.occurenceCount}</p>
                    </div>
                    <div className="w-px h-10 bg-white/10" />
                    <div>
                      <p className="text-stone-500 text-[10px] uppercase font-bold tracking-widest">Weight</p>
                      <p className="text-2xl font-serif">High Priority</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white/5 backdrop-blur-md p-8 rounded-3xl border border-white/10">
                   <h5 className="text-xs font-bold uppercase tracking-widest text-[#D4AF37] mb-4 flex items-center gap-2">
                     <Link2 size={16}/> Cross-Textual Mirror
                   </h5>
                   <p className="text-sm text-stone-300 leading-relaxed mb-4">
                     In the <strong>{deepDiveResult.crossMirror.otherSource}</strong>, this concept mirrors as <strong>"{deepDiveResult.crossMirror.mirrorTerm}"</strong>.
                   </p>
                   <p className="text-xs text-stone-400 italic">
                     {deepDiveResult.crossMirror.contrast}
                   </p>
                </div>
              </div>
            </section>

            {/* Etymology & Narrative */}
            <section className="grid md:grid-cols-2 gap-12">
               <div className="bg-white p-10 rounded-[2.5rem] shadow-xl border border-stone-100">
                  <h4 className="text-xl font-serif mb-8 flex items-center gap-3">
                    <History className="text-[#9A7E6F]" /> Etymological Root Tracking
                  </h4>
                  <div className="space-y-6">
                    <div className="flex items-start gap-4">
                       <div className="w-10 h-10 bg-stone-100 rounded-full flex items-center justify-center shrink-0 font-bold text-[#9A7E6F]">1</div>
                       <div>
                          <p className="text-[10px] uppercase font-bold text-stone-400">Original Root</p>
                          <p className="text-lg font-serif italic text-[#2D2424]">{deepDiveResult.etymology.root}</p>
                       </div>
                    </div>
                    <div className="flex items-start gap-4">
                       <div className="w-10 h-10 bg-stone-100 rounded-full flex items-center justify-center shrink-0 font-bold text-[#9A7E6F]">2</div>
                       <div>
                          <p className="text-[10px] uppercase font-bold text-stone-400">Primary Meaning</p>
                          <p className="text-lg font-serif italic text-[#2D2424]">{deepDiveResult.etymology.originalMeaning}</p>
                       </div>
                    </div>
                    <div className="flex items-start gap-4">
                       <div className="w-10 h-10 bg-stone-100 rounded-full flex items-center justify-center shrink-0 font-bold text-[#9A7E6F]">3</div>
                       <div>
                          <p className="text-[10px] uppercase font-bold text-stone-400">Linguistic Evolution</p>
                          <p className="text-sm text-stone-600 leading-relaxed">{deepDiveResult.etymology.evolution}</p>
                       </div>
                    </div>
                  </div>
               </div>

               <div className="relative group rounded-[2.5rem] overflow-hidden shadow-2xl bg-stone-200">
                 {deepDiveResult.imageUrl && (
                   <img src={deepDiveResult.imageUrl} className="w-full h-full object-cover transition-transform duration-[3s] group-hover:scale-110" />
                 )}
                 <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                 <div className="absolute bottom-8 left-8 right-8 text-white">
                    <h5 className="text-2xl font-serif mb-2">Manifestation: {deepDiveResult.word}</h5>
                    <p className="text-xs text-stone-300 leading-relaxed italic">{deepDiveResult.narrative.substring(0, 150)}...</p>
                 </div>
               </div>
            </section>

            {/* Frequency Analysis Plugin */}
            <section className="bg-stone-50 p-12 rounded-[3rem] border border-stone-200">
               <h4 className="text-xl font-serif mb-8 flex items-center gap-3">
                 <Trello className="text-[#9A7E6F]" /> Frequency & Weighting Analysis
               </h4>
               <p className="text-stone-700 leading-relaxed italic font-serif text-lg mb-10">
                 {deepDiveResult.frequencyAnalysis}
               </p>
               <div className="grid md:grid-cols-3 gap-6">
                 {deepDiveResult.verses.map((v, i) => (
                   <div key={i} className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm hover:shadow-lg transition-all">
                      <p className="text-[9px] font-bold uppercase tracking-widest text-[#9A7E6F] mb-3">{v.citation}</p>
                      <p className="text-sm font-serif italic mb-4">"{v.verse}"</p>
                      <p className="text-[10px] text-stone-400 leading-relaxed">{v.context}</p>
                   </div>
                 ))}
               </div>
            </section>
          </div>
        )}

        {/* Loading / Empty States */}
        {isLoading && (
          <div className="py-32 flex flex-col items-center">
            <div className="relative">
              <div className="w-20 h-20 border-8 border-stone-100 border-t-[#2D2424] rounded-full animate-spin"></div>
              <BookOpen className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[#9A7E6F]" size={24} />
            </div>
            <p className="mt-8 text-stone-400 font-serif italic text-xl animate-pulse">Consulting the Ancient Scriptorium...</p>
          </div>
        )}

        {!isLoading && !narrativeResult && !deepDiveResult && (
          <div className="py-40 flex flex-col items-center text-center opacity-30">
            <Layers size={64} className="mb-6 text-stone-300" />
            <h3 className="text-2xl font-serif italic">The Archives are Silent</h3>
            <p className="text-[10px] uppercase font-bold tracking-[0.4em] text-stone-400 mt-2">Select a mode and begin your inquiry</p>
          </div>
        )}
      </main>

      <footer className="bg-stone-50 border-t border-stone-200 py-20 mt-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
            <div>
              <h6 className="text-[10px] uppercase tracking-[0.2em] font-black text-stone-400 mb-6">Library Hierarchy</h6>
              <ul className="space-y-3">
                 {CHRONOLOGY.slice(0, 4).map(c => <li key={c.name} className="text-xs text-stone-600 font-bold">{c.name}</li>)}
              </ul>
            </div>
            <div>
              <h6 className="text-[10px] uppercase tracking-[0.2em] font-black text-stone-400 mb-6">Core Sources</h6>
              <ul className="space-y-3">
                 {CHRONOLOGY.slice(4).map(c => <li key={c.name} className="text-xs text-stone-600 font-bold">{c.name}</li>)}
              </ul>
            </div>
            <div className="md:col-span-2 flex flex-col items-end">
              <div className="flex gap-4 mb-8">
                 <div className="h-2 w-20 bg-[#2D2424] rounded-full" />
                 <div className="h-2 w-10 bg-[#EBD9B4] rounded-full" />
              </div>
              <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest text-right max-w-xs">
                © THE PRIEST ENGINE 2.0. SYNTHESIZING HUMAN FAITH THROUGH COMPUTATIONAL THEOLOGY. 
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<ThePriestApp />);
