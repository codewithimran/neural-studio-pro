import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Download, 
  History, 
  Settings, 
  Volume2, 
  Mic2, 
  Trash2, 
  ChevronRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileAudio,
  Layers,
  X,
  Share2,
  Info,
  ExternalLink,
  Save,
  RotateCcw,
  Heart,
  Star,
  Sliders,
  Type,
  Languages,
  Zap,
  Music,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { cn } from './lib/utils';
import { synthesizeSpeech, VOICES, TTSOptions } from './services/ttsService';

interface HistoryItem {
  id: string;
  text: string;
  voiceId: string;
  timestamp: number;
  audioUrl: string;
  isFavorite?: boolean;
  speed: number;
  pitch: number;
}

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const Modal = ({ isOpen, onClose, title, children }: ModalProps) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-2xl bg-[#121214] border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden"
        >
          <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
            <h3 className="text-xl font-semibold text-zinc-100">{title}</h3>
            <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-full transition-colors text-zinc-400">
              <X size={20} />
            </button>
          </div>
          <div className="p-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
            {children}
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

const TONES = [
  { id: 'neutral', name: 'Neutral', prompt: '' },
  { id: 'cheerful', name: 'Cheerful', prompt: 'Say this cheerfully: ' },
  { id: 'serious', name: 'Serious', prompt: 'Say this seriously: ' },
  { id: 'whisper', name: 'Whisper', prompt: 'Say this in a whisper: ' },
  { id: 'excited', name: 'Excited', prompt: 'Say this excitedly: ' },
  { id: 'angry', name: 'Angry', prompt: 'Say this angrily: ' },
  { id: 'sad', name: 'Sad', prompt: 'Say this sadly: ' },
  { id: 'calm', name: 'Calm', prompt: 'Say this calmly: ' },
];

const STYLES = [
  { id: 'default', name: 'Default', prompt: '' },
  { id: 'storytelling', name: 'Storytelling', prompt: 'Use a storytelling style: ' },
  { id: 'news', name: 'News Anchor', prompt: 'Speak like a news anchor: ' },
  { id: 'casual', name: 'Casual', prompt: 'Speak in a casual, conversational tone: ' },
  { id: 'formal', name: 'Formal', prompt: 'Speak in a very formal and professional manner: ' },
];

const LANGUAGES = [
  { id: 'en', name: 'English', flag: '🇺🇸', prompt: 'Speak in English: ' },
  { id: 'es', name: 'Spanish', flag: '🇪🇸', prompt: 'Speak in Spanish: ' },
  { id: 'fr', name: 'French', flag: '🇫🇷', prompt: 'Speak in French: ' },
  { id: 'de', name: 'German', flag: '🇩🇪', prompt: 'Speak in German: ' },
  { id: 'it', name: 'Italian', flag: '🇮🇹', prompt: 'Speak in Italian: ' },
  { id: 'ja', name: 'Japanese', flag: '🇯🇵', prompt: 'Speak in Japanese: ' },
];

export default function App() {
  const [text, setText] = useState('');
  const [selectedVoice, setSelectedVoice] = useState(VOICES[0].id);
  const [voiceTab, setVoiceTab] = useState<'standard' | 'custom'>('standard');
  const [selectedTone, setSelectedTone] = useState(TONES[0].id);
  const [selectedStyle, setSelectedStyle] = useState(STYLES[0].id);
  const [selectedLang, setSelectedLang] = useState(LANGUAGES[0].id);
  const [speed, setSpeed] = useState(1.0);
  const [pitch, setPitch] = useState(0.0);
  const [volume, setVolume] = useState(1.0);
  const [isSSML, setIsSSML] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [currentAudio, setCurrentAudio] = useState<string | null>(null);
  const [isPreviewing, setIsPreviewing] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'favorites'>('all');
  
  // Modals state
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isDictionaryModalOpen, setIsDictionaryModalOpen] = useState(false);
  const [isSmartFormatting, setIsSmartFormatting] = useState(true);
  const [batchText, setBatchText] = useState('');
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });
  const [dictionary, setDictionary] = useState<{word: string, replacement: string}[]>([]);
  const [newWord, setNewWord] = useState('');
  const [newReplacement, setNewReplacement] = useState('');
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const savedHistory = localStorage.getItem('tts_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }

    const savedDict = localStorage.getItem('tts_dictionary');
    if (savedDict) {
      try {
        setDictionary(JSON.parse(savedDict));
      } catch (e) {
        console.error("Failed to load dictionary", e);
      }
    }
  }, []);

  const saveDictionary = (newDict: {word: string, replacement: string}[]) => {
    setDictionary(newDict);
    localStorage.setItem('tts_dictionary', JSON.stringify(newDict));
  };

  const saveHistory = (newHistory: HistoryItem[]) => {
    setHistory(newHistory);
    localStorage.setItem('tts_history', JSON.stringify(newHistory));
  };

  const handleSynthesize = async (inputText: string = text, voiceId: string = selectedVoice, s: number = speed, p: number = pitch) => {
    if (!inputText.trim()) return;
    
    setIsSynthesizing(true);
    setError(null);
    
    try {
      const tone = TONES.find(t => t.id === selectedTone);
      const style = STYLES.find(s => s.id === selectedStyle);
      const lang = LANGUAGES.find(l => l.id === selectedLang);
      
      let processedText = inputText;
      
      // Apply smart formatting
      if (isSmartFormatting && !isSSML) {
        processedText = `Format the following text for natural speech (expand abbreviations, handle homonyms correctly, and format numbers): ${processedText}`;
      }

      // Apply dictionary replacements
      if (!isSSML) {
        dictionary.forEach(({ word, replacement }) => {
          const regex = new RegExp(`\\b${word}\\b`, 'gi');
          processedText = processedText.replace(regex, replacement);
        });
      }

      let finalPrompt = processedText;
      
      if (!isSSML) {
        const speedPrompt = s !== 1.0 ? `Speak at ${s.toFixed(1)}x speed: ` : '';
        const pitchPrompt = p !== 0.0 ? `Use a ${p > 0 ? 'higher' : 'lower'} pitch: ` : '';
        finalPrompt = (lang?.prompt || '') + (style?.prompt || '') + (tone?.prompt || '') + speedPrompt + pitchPrompt + processedText;
      }

      const base64Audio = await synthesizeSpeech({
        text: finalPrompt,
        voiceId,
        speakingRate: s,
        pitch: p
      });
      
      const audioUrl = `data:audio/wav;base64,${base64Audio}`;
      setCurrentAudio(audioUrl);
      
      const newItem: HistoryItem = {
        id: Math.random().toString(36).substring(7),
        text: inputText,
        voiceId,
        timestamp: Date.now(),
        audioUrl,
        speed: s,
        pitch: p
      };
      
      saveHistory([newItem, ...history].slice(0, 50));
      
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.volume = volume;
        audioRef.current.play();
      }
    } catch (err: any) {
      setError(err.message || "Synthesis failed. Please check your API key.");
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleBatchSynthesize = async () => {
    const lines = batchText.split('\n').filter(line => line.trim());
    if (lines.length === 0) return;
    
    setIsBatchModalOpen(false);
    setIsSynthesizing(true);
    setBatchProgress({ current: 0, total: lines.length });
    
    for (let i = 0; i < lines.length; i++) {
      try {
        setBatchProgress({ current: i + 1, total: lines.length });
        await handleSynthesize(lines[i], selectedVoice);
        await new Promise(r => setTimeout(r, 800));
      } catch (e) {
        console.error("Batch item failed", e);
      }
    }
    setIsSynthesizing(false);
    setBatchProgress({ current: 0, total: 0 });
  };

  const handlePreviewVoice = async (voiceId: string) => {
    const voice = VOICES.find(v => v.id === voiceId);
    if (!voice) return;
    
    setIsPreviewing(voiceId);
    try {
      const base64Audio = await synthesizeSpeech({
        text: voice.sample || "Hello, this is a preview.",
        voiceId,
        speakingRate: speed,
        pitch: pitch
      });
      const audioUrl = `data:audio/wav;base64,${base64Audio}`;
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.play();
      }
    } catch (err) {
      console.error("Preview failed", err);
    } finally {
      setIsPreviewing(null);
    }
  };

  const deleteHistoryItem = (id: string) => {
    saveHistory(history.filter(item => item.id !== id));
  };

  const toggleFavorite = (id: string) => {
    saveHistory(history.map(item => 
      item.id === id ? { ...item, isFavorite: !item.isFavorite } : item
    ));
  };

  const clearHistory = () => {
    if (confirm("Are you sure you want to clear all history?")) {
      saveHistory([]);
    }
  };

  const playHistoryItem = (item: HistoryItem) => {
    if (audioRef.current) {
      audioRef.current.src = item.audioUrl;
      audioRef.current.play();
      setCurrentAudio(item.audioUrl);
    }
  };

  const downloadAudio = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename.slice(0, 20)}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const shareAudio = async (url: string, text: string) => {
    try {
      if (navigator.share) {
        const response = await fetch(url);
        const blob = await response.blob();
        const file = new File([blob], "speech.wav", { type: "audio/wav" });
        await navigator.share({
          title: 'Neural Studio Speech',
          text: `Check out this AI generated speech: "${text.slice(0, 50)}..."`,
          files: [file]
        });
      } else {
        await navigator.clipboard.writeText(url);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      }
    } catch (e) {
      console.error("Sharing failed", e);
    }
  };

  const exportHistory = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(history));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "tts_history_export.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const filteredHistory = activeTab === 'all' ? history : history.filter(item => item.isFavorite);

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#E4E4E7] font-sans selection:bg-emerald-500/30">
      {/* Background Atmosphere */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Input & Controls */}
        <div className="lg:col-span-7 space-y-6 sm:space-y-8">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-3 text-emerald-400">
                <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                  <Mic2 size={24} />
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight uppercase letter-spacing-wider">Neural Studio Pro</h1>
              </div>
              <p className="text-zinc-400 text-xs sm:text-sm">Professional AI voice generation with high-fidelity neural synthesis.</p>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsDictionaryModalOpen(true)}
                className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/30 transition-all"
                title="Pronunciation Dictionary"
              >
                <Type size={20} />
              </button>
              <button 
                onClick={() => setIsBatchModalOpen(true)}
                className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/30 transition-all"
                title="Batch Processing"
              >
                <Layers size={20} />
              </button>
              <button 
                onClick={() => setIsSettingsModalOpen(true)}
                className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/30 transition-all"
                title="Settings"
              >
                <Settings size={20} />
              </button>
            </div>
          </header>

          <div className="space-y-6">
            <div className="relative group">
              <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
                <button
                  onClick={() => setIsSSML(!isSSML)}
                  className={cn(
                    "px-2 py-1 rounded text-[10px] font-bold transition-all border",
                    isSSML 
                      ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" 
                      : "bg-zinc-800 border-zinc-700 text-zinc-500 hover:text-zinc-400"
                  )}
                  title="Toggle SSML Mode"
                >
                  SSML
                </button>
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={isSSML ? "<speak>Enter SSML here...</speak>" : "Enter text to synthesize..."}
                className="w-full h-48 sm:h-64 bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4 sm:p-6 text-base sm:text-lg resize-none focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-zinc-600 backdrop-blur-sm"
              />
              <div className="absolute bottom-4 right-4 flex items-center gap-3">
                <button 
                  onClick={() => setText('')}
                  className="p-2 text-zinc-500 hover:text-zinc-300 transition-colors"
                  title="Clear Text"
                >
                  <RotateCcw size={14} />
                </button>
                <div className="text-[10px] text-zinc-500 font-mono bg-black/40 px-2 py-1 rounded backdrop-blur-md">
                  {text.length} characters
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold flex items-center gap-2">
                      <Volume2 size={12} /> Voice Profile
                    </label>
                    <div className="flex p-0.5 bg-zinc-950 rounded-lg border border-zinc-800">
                      <button 
                        onClick={() => setVoiceTab('standard')}
                        className={cn(
                          "px-2 py-1 text-[8px] font-bold rounded transition-all",
                          voiceTab === 'standard' ? "bg-zinc-800 text-emerald-400" : "text-zinc-600 hover:text-zinc-400"
                        )}
                      >
                        STANDARD
                      </button>
                      <button 
                        onClick={() => setVoiceTab('custom')}
                        className={cn(
                          "px-2 py-1 text-[8px] font-bold rounded transition-all",
                          voiceTab === 'custom' ? "bg-zinc-800 text-emerald-400" : "text-zinc-600 hover:text-zinc-400"
                        )}
                      >
                        CUSTOM
                      </button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-2">
                    {voiceTab === 'standard' ? (
                      VOICES.map((voice) => (
                        <div
                          key={voice.id}
                          className={cn(
                            "group flex items-center justify-between p-3 rounded-xl border transition-all text-left relative overflow-hidden",
                            selectedVoice === voice.id 
                              ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-400" 
                              : "bg-zinc-900/30 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                          )}
                        >
                          <button
                            onClick={() => setSelectedVoice(voice.id)}
                            className="flex-1 text-left"
                          >
                            <div className="text-sm font-medium">{voice.name}</div>
                            <div className="text-[10px] opacity-60">{voice.description}</div>
                          </button>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handlePreviewVoice(voice.id)}
                              disabled={isPreviewing !== null}
                              className={cn(
                                "p-1.5 rounded-lg hover:bg-black/20 transition-colors",
                                isPreviewing === voice.id ? "text-emerald-400 animate-pulse" : "text-zinc-500"
                              )}
                              title="Preview Voice"
                            >
                              {isPreviewing === voice.id ? <Loader2 size={14} className="animate-spin" /> : <Volume2 size={14} />}
                            </button>
                            {selectedVoice === voice.id && <CheckCircle2 size={14} className="text-emerald-400" />}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-8 border border-dashed border-zinc-800 rounded-2xl flex flex-col items-center justify-center text-center space-y-4">
                        <div className="p-4 bg-zinc-900/50 rounded-full text-zinc-600">
                          <Star size={32} />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-sm font-medium text-zinc-300">Voice Cloning</h4>
                          <p className="text-[10px] text-zinc-500 max-w-[200px]">Create a custom voice profile based on your own recordings. (Enterprise Only)</p>
                        </div>
                        <button className="px-4 py-2 bg-zinc-800 text-zinc-400 rounded-lg text-[10px] font-bold hover:bg-zinc-700 transition-all">
                          UPGRADE TO PRO
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-6">
                  <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold px-1 flex items-center gap-2">
                    <Sliders size={12} /> Customization
                  </label>
                  
                  <div className="space-y-6 bg-zinc-900/30 border border-zinc-800 p-6 rounded-2xl backdrop-blur-sm">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] text-zinc-500 uppercase font-bold">Language</label>
                        <select 
                          value={selectedLang}
                          onChange={(e) => setSelectedLang(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-xs focus:outline-none focus:border-emerald-500/50"
                        >
                          {LANGUAGES.map(lang => (
                            <option key={lang.id} value={lang.id}>{lang.flag} {lang.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] text-zinc-500 uppercase font-bold">Tone</label>
                        <select 
                          value={selectedTone}
                          onChange={(e) => setSelectedTone(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-xs focus:outline-none focus:border-emerald-500/50"
                        >
                          {TONES.map(tone => (
                            <option key={tone.id} value={tone.id}>{tone.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold">Style Variation</label>
                      <div className="flex flex-wrap gap-2">
                        {STYLES.map(style => (
                          <button
                            key={style.id}
                            onClick={() => setSelectedStyle(style.id)}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-[10px] font-medium transition-all border",
                              selectedStyle === style.id
                                ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-400"
                                : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700"
                            )}
                          >
                            {style.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3 relative group/speed">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-zinc-400">Speaking Rate</span>
                        <motion.span 
                          key={speed}
                          initial={{ scale: 1.2, color: '#34d399' }}
                          animate={{ scale: 1, color: '#10b981' }}
                          className="text-xs font-mono text-emerald-400"
                        >
                          {speed.toFixed(1)}x
                        </motion.span>
                      </div>

                      {/* Visual Feedback: Speed Pulse */}
                      <div className="h-6 flex items-center justify-center gap-2 bg-black/20 rounded-lg border border-zinc-800/50">
                        <motion.div
                          animate={{ 
                            scale: [1, 1 + (speed - 0.5) * 0.5, 1],
                            opacity: [0.3, 0.6, 0.3]
                          }}
                          transition={{ 
                            duration: Math.max(0.2, 2 / speed), 
                            repeat: Infinity,
                            ease: "easeInOut"
                          }}
                          className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                        />
                        <div className="text-[8px] font-mono text-zinc-600 uppercase tracking-tighter">PULSE SYNC</div>
                      </div>

                      <input 
                        type="range" 
                        min="0.5" 
                        max="2.0" 
                        step="0.1" 
                        value={speed} 
                        onChange={(e) => setSpeed(parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 relative z-10"
                      />
                    </div>

                    <div className="space-y-3 relative group/pitch">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-zinc-400">Pitch Adjustment</span>
                        <motion.span 
                          key={pitch}
                          initial={{ scale: 1.2, color: '#34d399' }}
                          animate={{ scale: 1, color: '#10b981' }}
                          className="text-xs font-mono text-emerald-400"
                        >
                          {pitch > 0 ? '+' : ''}{pitch.toFixed(1)}
                        </motion.span>
                      </div>
                      
                      {/* Visual Feedback: Frequency Wave */}
                      <div className="h-6 flex items-center justify-center gap-1 overflow-hidden px-2 bg-black/20 rounded-lg border border-zinc-800/50">
                        {[...Array(15)].map((_, i) => (
                          <motion.div
                            key={i}
                            animate={{ 
                              height: pitch === 0 ? 4 : [4, 4 + (Math.abs(pitch) / 2) * (Math.sin(i * 0.8) + 1.2), 4],
                              backgroundColor: pitch > 0 ? '#10b981' : pitch < 0 ? '#3b82f6' : '#3f3f46'
                            }}
                            transition={{ 
                              duration: pitch === 0 ? 1 : Math.max(0.2, 1.5 - Math.abs(pitch) * 0.05), 
                              repeat: Infinity,
                              delay: i * 0.03,
                              ease: "easeInOut"
                            }}
                            className="w-1 rounded-full opacity-60"
                          />
                        ))}
                      </div>

                      <input 
                        type="range" 
                        min="-20.0" 
                        max="20.0" 
                        step="1.0" 
                        value={pitch} 
                        onChange={(e) => setPitch(parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 relative z-10"
                      />
                      
                      {/* Glow effect based on pitch */}
                      <motion.div 
                        animate={{ 
                          opacity: Math.abs(pitch) / 40,
                          scale: 1 + Math.abs(pitch) / 100,
                          backgroundColor: pitch > 0 ? '#10b981' : '#3b82f6'
                        }}
                        className="absolute -inset-2 blur-xl rounded-full -z-10 pointer-events-none"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-zinc-400">Output Volume</span>
                        <span className="text-xs font-mono text-emerald-400">{Math.round(volume * 100)}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="1" 
                        step="0.01" 
                        value={volume} 
                        onChange={(e) => {
                          setVolume(parseFloat(e.target.value));
                          if (audioRef.current) audioRef.current.volume = parseFloat(e.target.value);
                        }}
                        className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => handleSynthesize()}
                    disabled={isSynthesizing || !text.trim()}
                    className={cn(
                      "w-full py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/10",
                      isSynthesizing || !text.trim()
                        ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                        : "bg-emerald-500 hover:bg-emerald-400 text-black active:scale-[0.98]"
                    )}
                  >
                    {isSynthesizing ? (
                      <div className="flex flex-col items-center gap-2">
                        <div className="flex items-center gap-2">
                          <Loader2 className="animate-spin" size={20} />
                          <span>{batchProgress.total > 0 ? `Processing ${batchProgress.current}/${batchProgress.total}` : 'Synthesizing...'}</span>
                        </div>
                        {batchProgress.total > 0 && (
                          <div className="w-48 h-1 bg-zinc-800 rounded-full overflow-hidden">
                            <motion.div 
                              className="h-full bg-emerald-500"
                              initial={{ width: 0 }}
                              animate={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <Zap size={20} />
                        Generate Speech
                      </>
                    )}
                  </button>
                </div>

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3 text-red-400 text-xs"
                  >
                    <AlertCircle size={16} className="shrink-0" />
                    <p>{error}</p>
                  </motion.div>
                )}

                {currentAudio && (
                  <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl space-y-3 backdrop-blur-md">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Current Output</span>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => downloadAudio(currentAudio, "synthesis")}
                          className="p-2 text-zinc-400 hover:text-emerald-400 transition-colors"
                          title="Download"
                        >
                          <Download size={18} />
                        </button>
                        <button 
                          onClick={() => shareAudio(currentAudio, text)}
                          className={cn(
                            "p-2 transition-colors",
                            isCopied ? "text-emerald-400" : "text-zinc-400 hover:text-emerald-400"
                          )}
                          title="Share"
                        >
                          {isCopied ? <CheckCircle2 size={18} /> : <Share2 size={18} />}
                        </button>
                      </div>
                    </div>
                    <audio ref={audioRef} controls className="w-full h-10 brightness-90 contrast-125" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: History */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-zinc-900/30 border border-zinc-800 rounded-2xl flex flex-col h-[calc(100vh-6rem)] backdrop-blur-sm">
            <div className="p-6 border-b border-zinc-800 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-zinc-300">
                  <History size={18} />
                  <h2 className="font-medium">Studio History</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={exportHistory}
                    className="p-2 text-zinc-500 hover:text-zinc-300 transition-colors"
                    title="Export History (JSON)"
                  >
                    <Download size={16} />
                  </button>
                  <button 
                    onClick={() => {
                      if (history.length === 0) return;
                      history.forEach((item, idx) => {
                        setTimeout(() => downloadAudio(item.audioUrl, `batch_${idx}_${item.text}`), idx * 500);
                      });
                    }}
                    className="p-2 text-zinc-500 hover:text-emerald-400 transition-colors"
                    title="Download All Audio"
                  >
                    <Layers size={16} />
                  </button>
                  <button 
                    onClick={clearHistory}
                    className="p-2 text-zinc-500 hover:text-red-400 transition-colors"
                    title="Clear All"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="flex p-1 bg-zinc-950/50 rounded-lg border border-zinc-800">
                <button 
                  onClick={() => setActiveTab('all')}
                  className={cn(
                    "flex-1 py-2 text-xs font-medium rounded-md transition-all",
                    activeTab === 'all' ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  All Activity
                </button>
                <button 
                  onClick={() => setActiveTab('favorites')}
                  className={cn(
                    "flex-1 py-2 text-xs font-medium rounded-md transition-all flex items-center justify-center gap-2",
                    activeTab === 'favorites' ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  <Heart size={12} className={activeTab === 'favorites' ? "fill-red-500 text-red-500" : ""} />
                  Favorites
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              <AnimatePresence initial={false}>
                {filteredHistory.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-zinc-600 space-y-2 opacity-50">
                    <FileAudio size={48} strokeWidth={1} />
                    <p className="text-sm">{activeTab === 'favorites' ? 'No favorites yet' : 'No recent generations'}</p>
                  </div>
                ) : (
                  filteredHistory.map((item) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="group bg-zinc-900/50 border border-zinc-800/50 p-4 rounded-xl hover:border-zinc-700 transition-all"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-zinc-300 line-clamp-2 mb-2 italic">"{item.text}"</p>
                          <div className="flex items-center gap-3 text-[10px] text-zinc-500">
                            <span className="bg-zinc-800 px-2 py-0.5 rounded text-emerald-400/70">{item.voiceId}</span>
                            <span>{item.speed}x</span>
                            <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="flex gap-2">
                            <button 
                              onClick={() => toggleFavorite(item.id)}
                              className={cn(
                                "p-2 rounded-lg transition-colors",
                                item.isFavorite ? "bg-red-500/10 text-red-500" : "bg-zinc-800 text-zinc-500 hover:text-zinc-300"
                              )}
                            >
                              <Heart size={14} className={item.isFavorite ? "fill-current" : ""} />
                            </button>
                            <button 
                              onClick={() => playHistoryItem(item)}
                              className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg hover:bg-emerald-500/20"
                            >
                              <Play size={14} fill="currentColor" />
                            </button>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => downloadAudio(item.audioUrl, item.text)}
                              className="p-2 bg-zinc-800 text-zinc-500 rounded-lg hover:text-zinc-300"
                            >
                              <Download size={14} />
                            </button>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(item.text);
                                // Simple feedback could be added here if needed
                              }}
                              className="p-2 bg-zinc-800 text-zinc-500 rounded-lg hover:text-zinc-300"
                              title="Copy Text"
                            >
                              <Type size={14} />
                            </button>
                            <button 
                              onClick={() => deleteHistoryItem(item.id)}
                              className="p-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>

      {/* Modals */}
      <Modal 
        isOpen={isDictionaryModalOpen} 
        onClose={() => setIsDictionaryModalOpen(false)} 
        title="Pronunciation Dictionary"
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-400">Define custom replacements for specific words or abbreviations.</p>
            {dictionary.length > 0 && (
              <button 
                onClick={() => {
                  if (confirm("Clear all dictionary entries?")) saveDictionary([]);
                }}
                className="text-[10px] text-red-400 hover:text-red-300 transition-colors flex items-center gap-1"
              >
                <Trash2 size={10} /> CLEAR ALL
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input 
              type="text" 
              placeholder="Word (e.g. AI)" 
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:outline-none focus:border-emerald-500/50"
            />
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Replacement (e.g. Artificial Intelligence)" 
                value={newReplacement}
                onChange={(e) => setNewReplacement(e.target.value)}
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:outline-none focus:border-emerald-500/50"
              />
              <button 
                onClick={() => {
                  if (newWord && newReplacement) {
                    saveDictionary([...dictionary, { word: newWord, replacement: newReplacement }]);
                    setNewWord('');
                    setNewReplacement('');
                  }
                }}
                className="p-3 bg-emerald-500 text-black rounded-lg hover:bg-emerald-400"
              >
                <Save size={18} />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {dictionary.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-zinc-950 border border-zinc-800 rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono text-emerald-400">{item.word}</span>
                  <ChevronRight size={12} className="text-zinc-600" />
                  <span className="text-sm text-zinc-300">{item.replacement}</span>
                </div>
                <button 
                  onClick={() => saveDictionary(dictionary.filter((_, i) => i !== idx))}
                  className="p-2 text-zinc-500 hover:text-red-400 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            {dictionary.length === 0 && (
              <div className="py-8 text-center text-zinc-600 text-xs italic border border-dashed border-zinc-800 rounded-xl">
                No entries in dictionary yet.
              </div>
            )}
          </div>

          <div className="flex justify-end pt-4">
            <button 
              onClick={() => setIsDictionaryModalOpen(false)}
              className="px-6 py-2 bg-zinc-800 text-zinc-200 rounded-lg font-semibold text-sm hover:bg-zinc-700"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>

      <Modal 
        isOpen={isBatchModalOpen} 
        onClose={() => setIsBatchModalOpen(false)} 
        title="Batch Processing"
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-400">Enter multiple sentences, each on a new line. They will be synthesized one by one.</p>
          <textarea
            value={batchText}
            onChange={(e) => setBatchText(e.target.value)}
            placeholder="Line 1: Hello world&#10;Line 2: This is a batch test..."
            className="w-full h-48 bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-sm resize-none focus:outline-none focus:border-emerald-500/50 transition-all"
          />
          <div className="flex justify-end gap-3">
            <button 
              onClick={() => setIsBatchModalOpen(false)}
              className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200"
            >
              Cancel
            </button>
            <button 
              onClick={handleBatchSynthesize}
              disabled={!batchText.trim()}
              className="px-6 py-2 bg-emerald-500 text-black rounded-lg font-semibold text-sm hover:bg-emerald-400 disabled:opacity-50"
            >
              Start Batch
            </button>
          </div>
        </div>
      </Modal>

      <Modal 
        isOpen={isSettingsModalOpen} 
        onClose={() => setIsSettingsModalOpen(false)} 
        title="Studio Settings"
      >
        <div className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="text-sm font-medium text-zinc-200">Smart Formatting</h4>
                <p className="text-xs text-zinc-500">Automatically optimize text for natural pronunciation.</p>
              </div>
              <div 
                onClick={() => setIsSmartFormatting(!isSmartFormatting)}
                className={cn(
                  "w-12 h-6 rounded-full relative cursor-pointer transition-colors",
                  isSmartFormatting ? "bg-emerald-500" : "bg-zinc-800"
                )}
              >
                <motion.div 
                  animate={{ x: isSmartFormatting ? 24 : 4 }}
                  className="absolute top-1 w-4 h-4 bg-white rounded-full" 
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="text-sm font-medium text-zinc-200">Auto-play Generations</h4>
                <p className="text-xs text-zinc-500">Automatically play audio after synthesis completes.</p>
              </div>
              <div className="w-12 h-6 bg-emerald-500 rounded-full relative cursor-pointer opacity-50 cursor-not-allowed">
                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="text-sm font-medium text-zinc-200">High Quality Audio</h4>
                <p className="text-xs text-zinc-500">Enable 24kHz high-fidelity synthesis.</p>
              </div>
              <div className="w-12 h-6 bg-emerald-500 rounded-full relative cursor-pointer">
                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-zinc-800">
            <div className="flex items-center gap-3 text-zinc-500 mb-4">
              <Info size={16} />
              <span className="text-xs font-medium uppercase tracking-wider">About Neural Studio</span>
            </div>
            <div className="bg-zinc-900/50 rounded-xl p-4 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Version</span>
                <span className="text-zinc-300">2.5.0-pro</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Engine</span>
                <span className="text-zinc-300">Gemini 2.5 Flash</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Provider</span>
                <span className="text-zinc-300">Google AI Studio</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button 
              onClick={() => setIsSettingsModalOpen(false)}
              className="px-6 py-2 bg-zinc-800 text-zinc-200 rounded-lg font-semibold text-sm hover:bg-zinc-700"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #27272a; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #3f3f46; }
        
        input[type='range']::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 16px;
          background: #10b981;
          border-radius: 50%;
          cursor: pointer;
          border: 2px solid #0a0a0b;
          box-shadow: 0 0 10px rgba(16, 185, 129, 0.3);
        }
      `}} />
    </div>
  );
}
