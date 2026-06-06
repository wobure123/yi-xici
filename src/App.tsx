/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  Search, 
  Sparkles, 
  Compass, 
  ChevronRight, 
  SlidersHorizontal, 
  Activity, 
  Eye, 
  HelpCircle, 
  RotateCcw,
  CheckCircle2, 
  ArrowRight,
  Bookmark,
  Share2,
  BookmarkCheck,
  MapPin
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { passagesData } from './data';
import { trigramsData } from './data';
import { EpicChapter, Trigram } from './types';

// Chinese traditional numerals for chapter labels up to Chapter 15
const chNumeralsList: string[] = [
  "", 
  "第壹章", "第贰章", "第叁章", "第肆章", "第伍章", "第陆章", 
  "第柒章", "第捌章", "第玖章", "第十章", "第十一章", "第十二章", 
  "第十三章", "第十四章", "第十五章"
];

export default function App() {
  // Navigation & View States
  const [activeChapterId, setActiveChapterId] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'single' | 'continuous'>('single');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSidebar, setShowSidebar] = useState<boolean>(true);
  
  // Custom reading settings
  const [fontSize, setFontSize] = useState<'base' | 'lg' | 'xl' | '2xl'>('lg');
  const [showExplanation, setShowExplanation] = useState<boolean>(true);
  
  // Interactive Trigram side panel or selected interactive Trigram
  const [selectedTrigram, setSelectedTrigram] = useState<Trigram | null>(trigramsData[0]);
  const [searchHighlightCount, setSearchHighlightCount] = useState<number>(0);
  const [readingBookmarks, setReadingBookmarks] = useState<number[]>([1]); // Marked as read / current progress
  
  // Refs for scroll and anchor actions
  const chapterRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  // Clean layout helper
  const handleChapterClick = (id: number) => {
    setActiveChapterId(id);
    if (viewMode === 'continuous') {
      const element = chapterRefs.current[id];
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  // Toggle chapter bookmark completion state
  const toggleBookmark = (id: number) => {
    if (readingBookmarks.includes(id)) {
      setReadingBookmarks(readingBookmarks.filter(b => b !== id));
    } else {
      setReadingBookmarks([...readingBookmarks, id]);
    }
  };

  // Highlighter and Markdown bold parser
  const highlightText = (text: string | undefined, query: string, isDarkBg = false): React.ReactNode => {
    if (!text) return "";

    const highlightSegment = (segment: string, q: string): React.ReactNode => {
      if (!q.trim()) return segment;
      try {
        const regex = new RegExp(`(${q.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
        const parts = segment.split(regex);
        return (
          <>
            {parts.map((part, index) => 
              part.toLowerCase() === q.toLowerCase() ? (
                <mark 
                  key={index} 
                  className="bg-amber-200 text-amber-950 font-medium px-0.5 rounded shadow-xs border-b border-amber-500 animate-pulse"
                >
                  {part}
                </mark>
              ) : (
                part
              )
            )}
          </>
        );
      } catch (e) {
        return segment;
      }
    };

    if (text.includes('**')) {
      const mdParts = text.split('**');
      return (
        <>
          {mdParts.map((part, index) => {
            const isBold = index % 2 === 1;
            if (isBold) {
              return (
                <strong 
                  key={index} 
                  className={
                    isDarkBg 
                      ? "font-serif-title font-bold text-amber-300 border-b border-stone-700 tracking-wider mr-1 mt-1 md:mt-0"
                      : "font-serif-title font-bold text-amber-950 bg-amber-50/50 px-1 rounded-sm border-b border-amber-300 tracking-wide"
                  }
                >
                  {highlightSegment(part, query)}
                </strong>
              );
            } else {
              return <span key={index}>{highlightSegment(part, query)}</span>;
            }
          })}
        </>
      );
    }

    return highlightSegment(text, query);
  };

  // Compute search match counts on current dataset
  const currentChapterMatches = useMemo(() => {
    if (!searchQuery.trim()) return 0;
    let count = 0;
    const lowerQuery = searchQuery.toLowerCase();

    const checkText = (text: string) => {
      let tempCount = 0;
      let pos = text.toLowerCase().indexOf(lowerQuery);
      while (pos !== -1) {
        tempCount++;
        pos = text.toLowerCase().indexOf(lowerQuery, pos + lowerQuery.length);
      }
      return tempCount;
    };

    const chaptersToCheck = viewMode === 'single' 
      ? passagesData.filter(c => c.id === activeChapterId)
      : passagesData;

    chaptersToCheck.forEach((ch) => {
      count += checkText(ch.title);
      count += checkText(ch.originalText);
      count += checkText(ch.introduction);
      ch.breakdowns.forEach((br) => {
        count += checkText(br.title);
        if (br.text) count += checkText(br.text);
        count += checkText(br.literal);
        br.insights.forEach((ins) => {
          count += checkText(ins);
        });
      });
      ch.summaries.forEach((sum) => {
        count += checkText(sum);
      });
    });

    return count;
  }, [searchQuery, activeChapterId, viewMode]);

  // Current active chapter object in single viewmode
  const activeChapter = useMemo(() => {
    return passagesData.find(c => c.id === activeChapterId) || passagesData[0];
  }, [activeChapterId]);

  // Scroll to top when active chapter changes in single mode
  useEffect(() => {
    if (viewMode === 'single') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeChapterId, viewMode]);

  // Handle auto active chapter switches based on window scroll during continuous mode
  useEffect(() => {
    if (viewMode !== 'continuous') return;

    const handleScroll = () => {
      let nearestChapterId = activeChapterId;
      let minDistance = Infinity;

      passagesData.forEach((ch) => {
        const el = chapterRefs.current[ch.id];
        if (el) {
          const rect = el.getBoundingClientRect();
          const distance = Math.abs(rect.top - 120); // scroll threshold
          if (distance < minDistance) {
            minDistance = distance;
            nearestChapterId = ch.id;
          }
        }
      });

      if (nearestChapterId !== activeChapterId) {
        setActiveChapterId(nearestChapterId);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [viewMode, activeChapterId]);

  // Font size multiplier Tailwind helper
  const getContentFontSizeClass = () => {
    switch (fontSize) {
      case 'base': return 'text-base leading-relaxed text-stone-850';
      case 'lg': return 'text-lg leading-relaxed md:leading-loose text-stone-900';
      case 'xl': return 'text-xl leading-relaxed md:leading-loose text-stone-950 font-medium';
      case '2xl': return 'text-2xl leading-relaxed md:leading-loose font-serif-content text-stone-950 font-semibold';
      default: return 'text-lg leading-relaxed';
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8f2] text-stone-900 font-sans selection:bg-amber-100 selection:text-amber-900 relative">
      {/* Ancient Parchment Texture Background Layer */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-repeat bg-[radial-gradient(#8b5a2b_1px,transparent_1px)] [background-size:24px_24px]"></div>
      
      {/* Dynamic Reading Progress Ribbon at top */}
      <div className="sticky top-0 z-50 bg-[#fdfaf4]/95 backdrop-blur-md border-b border-stone-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          
          {/* Brand/Seal Badge */}
          <div className="flex items-center space-x-3">
            {/* Visual Red Seal: Represents Chinese Classic Identity */}
            <span className="flex items-center justify-center w-8 h-8 rounded-xs border-2 border-dashed border-red-600 bg-red-50 text-red-700 font-serif-title font-bold text-lg select-none shadow-[inset_0_0_4px_rgba(220,38,38,0.1)]">
              系
            </span>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl md:text-2xl font-serif-title font-bold text-stone-950 tracking-wider">
                  易经 · 系辞传
                </h1>
                <span className="text-[10px] bg-amber-100 border border-amber-300 text-amber-800 rounded-sm px-1 py-0.2 font-mono tracking-tighter">
                  XI CI ZHUAN
                </span>
              </div>
              <p className="text-xs text-stone-500 font-serif-content tracking-tight">系辞上下传 · 经典研考导读全篇（十五章节）</p>
            </div>
          </div>

          {/* Quick Active Search & Navigation Utility */}
          <div className="flex items-center space-x-2 flex-grow max-w-sm md:max-w-md w-full md:w-auto relative order-last md:order-none">
            <div className="relative w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索经文/释意 如 '一阴一阳' 或 '无咎'..."
                className="w-full bg-[#f6f3e9] text-sm text-stone-950 placeholder:text-stone-400 pl-9 pr-8 py-2 rounded-md border border-stone-300 focus:outline-hidden focus:border-amber-600 focus:ring-1 focus:ring-amber-500 transition-all duration-200"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-xs text-stone-400 hover:text-amber-700 font-sans"
                >
                  清除
                </button>
              )}
            </div>
            {searchQuery.trim() && (
              <div className="absolute top-12 left-0 right-0 bg-[#fefdf9] border-2 border-amber-600/90 rounded-md p-2 shadow-lg z-55 flex items-center justify-between text-xs animate-fade-in">
                <span className="text-stone-700 font-serif-content">
                  在全部经文中检索到 <b className="text-amber-800 text-sm font-mono">{currentChapterMatches}</b> 处匹配项
                </span>
                <span className="text-[10px] text-stone-400">实时黄色阴影标出</span>
              </div>
            )}
          </div>

          {/* Setup controls with adjustable font sizes */}
          <div className="flex items-center space-x-2 md:space-x-3">
            <div className="bg-[#f0ece0] p-0.5 rounded-md flex items-center text-xs text-stone-600 border border-stone-300">
              <button 
                onClick={() => setFontSize('base')}
                className={`px-2.5 py-1 rounded-sm transition-all duration-150 ${fontSize === 'base' ? 'bg-[#fdfbf6] text-stone-950 font-bold shadow-xs' : 'hover:text-stone-900'}`}
                title="细致字体"
              >
                小
              </button>
              <button 
                onClick={() => setFontSize('lg')}
                className={`px-2.5 py-1 rounded-sm transition-all duration-150 ${fontSize === 'lg' ? 'bg-[#fdfbf6] text-stone-950 font-bold shadow-xs' : 'hover:text-stone-900'}`}
                title="标准字体"
              >
                中
              </button>
              <button 
                onClick={() => setFontSize('xl')}
                className={`px-2.5 py-1 rounded-sm transition-all duration-150 ${fontSize === 'xl' ? 'bg-[#fdfbf6] text-stone-950 font-bold shadow-xs' : 'hover:text-stone-900'}`}
                title="气盛大字"
              >
                大
              </button>
              <button 
                onClick={() => setFontSize('2xl')}
                className={`px-2.5 py-1 rounded-sm transition-all duration-150 ${fontSize === '2xl' ? 'bg-[#fdfbf6] text-stone-950 font-bold shadow-xs' : 'hover:text-stone-900'}`}
                title="古典醒目大字"
              >
                巨
              </button>
            </div>

            {/* View Mode Toggle */}
            <div className="bg-[#f0ece0] p-0.5 rounded-md flex items-center text-xs text-stone-600 border border-stone-300">
              <button 
                onClick={() => setViewMode('single')}
                className={`px-2.5 py-1 rounded-sm transition-all duration-150 ${viewMode === 'single' ? 'bg-stone-900 text-amber-50 font-bold shadow-xs' : 'hover:text-stone-900'}`}
              >
                分章
              </button>
              <button 
                onClick={() => setViewMode('continuous')}
                className={`px-2.5 py-1 rounded-sm transition-all duration-150 ${viewMode === 'continuous' ? 'bg-stone-900 text-amber-50 font-bold shadow-xs' : 'hover:text-stone-900'}`}
              >
                连读
              </button>
            </div>

            {/* Sidebar toggle button */}
            <button
              onClick={() => setShowSidebar(prev => !prev)}
              className={`px-3 py-1.5 rounded-md flex items-center space-x-1 text-xs border transition-all duration-150 ${
                showSidebar 
                  ? 'bg-amber-100/80 border-amber-300 text-amber-900 font-medium' 
                  : 'bg-[#f0ece0] border-stone-300 text-stone-701 hover:text-stone-900'
              }`}
              title={showSidebar ? "收起篇目提纲以清爽阅读" : "展开篇目提纲快速定位"}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{showSidebar ? "收起提纲" : "展开提纲"}</span>
            </button>
          </div>
          
        </div>

        {/* Dynamic Chapter Reading Indicator */}
        <div className="w-full bg-stone-200/60 h-1">
          <motion.div 
            className="bg-[#b45309] h-full"
            initial={{ width: '0%' }}
            animate={{ width: `${(activeChapterId / passagesData.length) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Floating Left Trigram/Interactive Sidebar Widget (On desktops) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Dynamic Elegant Banner: Intention of Masterpieces */}
        <div className="bg-stone-900 text-[#fdf8f0] rounded-xl p-6 md:p-8 mb-8 border border-stone-800 shadow-md relative overflow-hidden">
          <div className="absolute right-0 bottom-0 translate-x-10 translate-y-6 opacity-5 pointer-events-none select-none">
            <Compass className="w-96 h-96" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            
            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <span className="text-amber-400 font-mono text-xs uppercase tracking-wider font-semibold">THE ESSENCE OF CHANGE</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-serif-title font-bold text-amber-100 tracking-wide">
                “易与天地准，故能弥纶天地之道”
              </h2>
              <p className="text-stone-300 text-sm md:text-base font-serif-content leading-relaxed">
                《系辞传》作为《周易》最重要的哲学论著，破译了乾坤开合、生死鬼神、崇德广业的大智慧。
                本讲全景收录<b>系辞上传与下传共十五篇</b>的核心总纲本经文及深度考意，摒除非理性迷信，助您在简明坦荡中，安土敦仁，通变处事。
              </p>
              
              {/* Statistical Progress row */}
              <div className="flex flex-wrap gap-4 pt-2 text-[#ebdcb5] text-xs font-serif-content">
                <div className="flex items-center space-x-1 bg-stone-800/80 px-2.5 py-1 rounded-xs border border-stone-700/60">
                  <span className="text-amber-400 font-bold">章节数量:</span>
                  <span>15篇全景研考详解</span>
                </div>
                <div className="flex items-center space-x-1 bg-stone-800/80 px-2.5 py-1 rounded-xs border border-stone-700/60">
                  <span className="text-amber-400 font-bold">已读进度:</span>
                  <span>{readingBookmarks.length} / {passagesData.length} 节已阅</span>
                </div>
                <div className="flex items-center space-x-1 bg-stone-800/80 px-2.5 py-1 rounded-xs border border-stone-700/60">
                  <span className="text-amber-400 font-bold">注释深度:</span>
                  <span>字面释与大道内涵全面对照</span>
                </div>
              </div>
            </div>

            {/* Rotating Taiji Graphic Widget */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center p-4 rounded-xl bg-stone-800/60 border border-stone-700/80 relative">
              <div className="absolute top-2 left-2">
                <span className="text-[10px] text-stone-500 font-mono">STEADY MOTION</span>
              </div>
              
              {/* SVG Animated custom Taiji */}
              <div className="relative flex items-center justify-center w-24 h-24 mb-3">
                <svg 
                  className="w-24 h-24 text-[#faf8f2] transition-transform duration-1000 ease-out select-none"
                  style={{ animation: 'spin 30s linear infinite' }}
                  viewBox="0 0 100 100"
                >
                  <circle cx="50" cy="50" r="48" fill="none" stroke="#aa7c11" strokeWidth="2" />
                  {/* Yin part (Black background) */}
                  <path d="M 50,2 A 24,24 0 0,0 50,50 A 24,24 0 0,1 50,98 A 48,48 0 0,0 50,2" fill="#aa7c11" />
                  {/* Yang part (White background, derived by default) */}
                  <path d="M 50,2 A 24,24 0 0,0 50,50 A 24,24 0 0,1 50,98 A 48,48 0 0,1 50,2" fill="#fff" />
                  {/* Left small circle with white dot inside the gold section */}
                  <circle cx="50" cy="26" r="24" fill="#aa7c11" />
                  <circle cx="50" cy="26" r="6" fill="#fff" />
                  {/* Right small circle with gold dot inside the white section */}
                  <circle cx="50" cy="74" r="24" fill="#fff" />
                  <circle cx="50" cy="74" r="6" fill="#aa7c11" />
                </svg>
                {/* Centre absolute helper */}
                <div className="absolute inset-0 m-auto w-4 h-4 bg-stone-900 rounded-full border border-amber-300 flex items-center justify-center pointer-events-none">
                  <div className="w-1 h-1 bg-amber-400 rounded-full"></div>
                </div>
              </div>

              <div className="text-center">
                <span className="text-xs font-serif-title text-amber-200 block font-bold tracking-widest">一阴一阳之谓道</span>
                <span className="text-[10px] text-stone-400 block font-mono mt-0.5">YIN & YANG BALANCE</span>
              </div>
            </div>

          </div>
        </div>

        {/* Dynamic Ribbon for Trigrams (八卦相荡) Interactive exploration */}
        <div className="bg-[#f6f2e4] rounded-xl p-5 mb-8 border border-stone-250 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-300/80">
            <div className="flex items-center space-x-2">
              <Compass className="w-5 h-5 text-amber-800" />
              <h3 className="text-sm font-serif-title font-bold text-stone-900 tracking-wider">
                《本源工具箱》 八卦相荡 · 卦象定位学
              </h3>
            </div>
            <span className="text-[11px] text-stone-500 font-serif-content">点击卦名，查阅字义与天道法则</span>
          </div>

          {/* Grid buttons of the eight trigrams */}
          <div className="grid grid-cols-4 md:grid-cols-8 gap-2 mb-4">
            {trigramsData.map((tri) => {
              const isActive = selectedTrigram?.name === tri.name;
              return (
                <button
                  key={tri.name}
                  onClick={() => setSelectedTrigram(tri)}
                  className={`py-2 px-1 rounded-lg border flex flex-col items-center justify-center transition-all duration-200 relative overflow-hidden ${
                    isActive 
                      ? 'bg-stone-900 border-stone-950 text-amber-100 shadow-md scale-102 z-10' 
                      : 'bg-[#faf8f2] hover:bg-stone-100 border-stone-300 text-stone-850'
                  }`}
                >
                  <span className={`text-2xl ${isActive ? 'text-amber-300' : 'text-stone-900'} font-serif-title font-normal`}>
                    {tri.symbol}
                  </span>
                  <div className="flex items-baseline space-x-0.5 mt-0.5">
                    <span className="text-xs font-serif-title font-bold">{tri.name}</span>
                    <span className="text-[9px] text-stone-400 font-mono">({tri.pinyin})</span>
                  </div>
                  <span className={`text-[10px] mt-0.5 font-serif-content px-1.5 py-0.2 rounded-full ${
                    isActive ? 'bg-stone-800 text-amber-200' : 'bg-stone-200/50 text-stone-600'
                  }`}>
                    {tri.nature} · {tri.attribute.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Detail viewer for currently clicked trigram */}
          <AnimatePresence mode="wait">
            {selectedTrigram && (
              <motion.div
                key={selectedTrigram.name}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.15 }}
                className="bg-[#f0ece0] rounded-lg p-4 border border-stone-300 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                {/* Lines Visual Representation */}
                <div className="md:col-span-3 flex flex-col items-center border-r md:border-stone-300 border-b md:border-b-0 pb-3 md:pb-0">
                  <div className="text-5xl font-mono text-stone-900 mb-2 leading-none select-none">
                    {selectedTrigram.symbol}
                  </div>
                  
                  {/* Drawing of the 3 lines */}
                  <div className="space-y-1.5 w-24">
                    {/* Rendered bottom to top as is typical, but we map from array index 0,1,2 */}
                    {[...selectedTrigram.lines].reverse().map((line, i) => (
                      <div key={i} className="flex justify-between items-center bg-stone-300/40 p-0.5 rounded-sm">
                        <span className="text-[8px] font-mono text-stone-500">爻 {3-i}</span>
                        {line === 'yang' ? (
                          <div className="w-14 h-2 bg-stone-900 rounded-sm" title="阳爻" />
                        ) : (
                          <div className="w-14 flex justify-between">
                            <div className="w-6.5 h-2 bg-stone-900 rounded-sm" title="阴爻" />
                            <div className="w-6.5 h-2 bg-stone-900 rounded-sm" title="阴爻" />
                          </div>
                        )}
                        <span className="text-[8px] font-mono text-stone-500">{line === 'yang' ? '刚' : '柔'}</span>
                      </div>
                    ))}
                  </div>
                  <span className="text-[9px] text-stone-400 mt-2 font-mono tracking-widest">从下往上三爻爻象</span>
                </div>

                {/* Text Explanation */}
                <div className="md:col-span-9 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-serif-title font-bold text-stone-900 flex items-center">
                      {selectedTrigram.name} 卦 ({selectedTrigram.symbol})
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-sm font-serif-content tracking-wider font-semibold ${
                      selectedTrigram.yinYang === 'yang' ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-stone-800 text-[#faf8f2]'
                    }`}>
                      {selectedTrigram.yinYang === 'yang' ? '天干阳刚' : '地支阴柔'}
                    </span>
                    <span className="text-xs text-stone-600 bg-stone-200 px-2 py-0.5 rounded-sm font-serif-title font-bold">
                      物象: {selectedTrigram.nature} (天象地理)
                    </span>
                    <span className="text-xs text-stone-600 bg-stone-200 px-2 py-0.5 rounded-sm font-serif-title font-bold">
                      德性: {selectedTrigram.attribute}
                    </span>
                  </div>
                  <p className="text-sm font-serif-content text-stone-850 leading-relaxed">
                    <b>卦意奥旨：</b>{selectedTrigram.description}
                  </p>
                  <p className="text-xs text-stone-500 italic font-serif-content flex items-center">
                    <span className="inline-block w-1.5 h-1.5 bg-amber-700 rounded-full mr-2"></span>
                    卦象启示：在《系辞》中，八卦并非迷信，而是“设卦观象，相摩相荡”，用最少的三画符号，高度概括了自然的引力、阻力与循环姿态。
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Major Two-Column Master View Frame */}
        <div className={`grid grid-cols-1 ${showSidebar ? "lg:grid-cols-4" : "lg:grid-cols-1"} gap-8`}>
          
          {/* Classical Timeline / Index column (Left pane on wide screens) */}
          {showSidebar && (
            <div className="lg:col-span-1 space-y-4">
            
            <div className="bg-[#fbf9f1] border border-stone-250 rounded-xl p-4 sticky top-28 shadow-xs">
              <div className="flex items-center space-x-2 pb-3 mb-3 border-b border-stone-200">
                <BookOpen className="w-4 h-4 text-amber-800" />
                <h4 className="font-serif-title font-bold text-sm tracking-wide text-stone-900">
                  系辞全篇 篇目提纲
                </h4>
              </div>

              {/* Step Navigation Cards with comfortable auto scroll height */}
              <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
                {/* 系辞上传 section */}
                <div>
                  <div className="text-[10px] font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded-xs mb-2 border-l border-amber-800 tracking-wider">
                    系辞上传 (第壹章 至 第陆章)
                  </div>
                  <div className="space-y-1.5">
                    {passagesData.filter(ch => ch.id <= 6).map((ch) => {
                      const isActive = activeChapterId === ch.id;
                      const isRead = readingBookmarks.includes(ch.id);

                      return (
                        <div
                          key={ch.id}
                          className={`group w-full text-left rounded-lg p-2.5 transition-all duration-300 border relative ${
                            isActive 
                              ? 'bg-[#f7f2dc] border-amber-600/60 shadow-xs' 
                              : 'bg-stone-50/35 hover:bg-[#fcfaf4] border-transparent hover:border-stone-200'
                          }`}
                        >
                          <button 
                            onClick={() => handleChapterClick(ch.id)}
                            className="absolute inset-0 w-full h-full cursor-pointer z-10"
                            aria-label={`跳转到 ${ch.title}`}
                          />

                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-1.5 overflow-hidden">
                              <span className="font-serif-title font-bold text-xs text-stone-400 group-hover:text-amber-800 transition-colors flex-shrink-0">
                                {chNumeralsList[ch.id]}
                              </span>
                              <span className="text-stone-300 flex-shrink-0">|</span>
                              <span className={`text-xs font-serif-title font-bold transition-colors truncate ${
                                isActive ? 'text-stone-950 font-black' : 'text-stone-700'
                              }`}>
                                {ch.title}
                              </span>
                            </div>
                            
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleBookmark(ch.id);
                              }}
                              className="relative z-20 p-0.5 text-stone-400 hover:text-amber-700 transition-colors flex-shrink-0"
                              title={isRead ? "已阅标记" : "标为已阅"}
                            >
                              {isRead ? (
                                <BookmarkCheck className="w-3.5 h-3.5 text-[#b45309]" />
                              ) : (
                                <Bookmark className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          <p className="text-[10px] text-stone-500 font-serif-content mt-0.5 line-clamp-1 group-hover:text-stone-700 transition-colors">
                            {ch.originalText}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 系辞下传 section */}
                <div className="pt-2 border-t border-stone-200/60">
                  <div className="text-[10px] font-bold text-rose-900 bg-rose-50/60 px-2 py-0.5 rounded-xs mb-2 border-l border-rose-800 tracking-wider">
                    系辞下传 (第柒章 至 第十五章)
                  </div>
                  <div className="space-y-1.5">
                    {passagesData.filter(ch => ch.id > 6).map((ch) => {
                      const isActive = activeChapterId === ch.id;
                      const isRead = readingBookmarks.includes(ch.id);

                      return (
                        <div
                          key={ch.id}
                          className={`group w-full text-left rounded-lg p-2.5 transition-all duration-300 border relative ${
                            isActive 
                              ? 'bg-[#f7f2dc] border-amber-600/60 shadow-xs' 
                              : 'bg-stone-50/35 hover:bg-[#fcfaf4] border-transparent hover:border-stone-200'
                          }`}
                        >
                          <button 
                            onClick={() => handleChapterClick(ch.id)}
                            className="absolute inset-0 w-full h-full cursor-pointer z-10"
                            aria-label={`跳转到 ${ch.title}`}
                          />

                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-1.5 overflow-hidden">
                              <span className="font-serif-title font-bold text-xs text-stone-400 group-hover:text-amber-800 transition-colors flex-shrink-0">
                                {chNumeralsList[ch.id]}
                              </span>
                              <span className="text-stone-300 flex-shrink-0">|</span>
                              <span className={`text-xs font-serif-title font-bold transition-colors truncate ${
                                isActive ? 'text-stone-950 font-black' : 'text-stone-700'
                              }`}>
                                {ch.title}
                              </span>
                            </div>
                            
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleBookmark(ch.id);
                              }}
                              className="relative z-20 p-0.5 text-stone-400 hover:text-amber-700 transition-colors flex-shrink-0"
                              title={isRead ? "已阅标记" : "标为已阅"}
                            >
                              {isRead ? (
                                <BookmarkCheck className="w-3.5 h-3.5 text-[#b45309]" />
                              ) : (
                                <Bookmark className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          <p className="text-[10px] text-stone-500 font-serif-content mt-0.5 line-clamp-1 group-hover:text-stone-700 transition-colors">
                            {ch.originalText}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* General Tips inside sidebar */}
              <div className="mt-4 bg-[#f3efe0] p-3 rounded-lg border border-stone-200 text-xs font-serif-content space-y-1.5">
                <span className="font-bold text-stone-800 flex items-center space-x-1">
                  <HelpCircle className="w-3.5 h-3.5 text-stone-600" />
                  <span>研考提示:</span>
                </span>
                <p className="text-stone-605 leading-relaxed">
                  《周易·系辞》原书分为上传与下传。我们在本演习馆中收录了<b>上传与下传共十五篇</b>的深度解读。您可以使用此侧栏轻松跟踪自己当前的阅读进度。
                </p>
                {readingBookmarks.length === passagesData.length && (
                  <div className="p-1 px-2 border border-emerald-600 bg-emerald-50 text-emerald-900 rounded-sm font-bold text-center mt-2 animate-bounce">
                    🎉 善补过！系辞十五篇圆满通阅！
                  </div>
                )}
              </div>

            </div>

          </div>
          )}

          {/* Core Content pane (Right column / occupies 3 spans on desktop screens, or centers if clean) */}
          <div className={`${showSidebar ? "lg:col-span-3" : "w-full max-w-6xl mx-auto"} space-y-6`}>
            
            {/* Displaying Single Chapter or Continuous Scroll View */}
            <AnimatePresence mode="wait">
              {viewMode === 'single' ? (
                // === SINGLE CHAPTER FOCUS VIEW MODE ===
                <motion.div
                  key={`single-${activeChapter.id}`}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* Real Master Card with detailed breakdown */}
                  <ChapterViewer 
                    chapter={activeChapter} 
                    fontSizeClass={getContentFontSizeClass()}
                    searchQuery={searchQuery}
                    highlightText={highlightText}
                    isBookmarked={readingBookmarks.includes(activeChapter.id)}
                    toggleBookmark={() => toggleBookmark(activeChapter.id)}
                  />
                  
                  {/* Bottom Pagination for quick chapter changes in single mode */}
                  <div className="flex items-center justify-between bg-[#fbf9f1] border border-stone-250 rounded-xl p-4 shadow-xs">
                    <button
                      onClick={() => activeChapter.id > 1 && setActiveChapterId(activeChapter.id - 1)}
                      disabled={activeChapter.id === 1}
                      className={`px-4 py-2 text-xs font-bold rounded-lg border transition-all ${
                        activeChapter.id === 1 
                          ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed' 
                          : 'border-stone-300 bg-[#faf8f2] text-stone-850 hover:bg-stone-100'
                      }`}
                    >
                      ← 上一章: {activeChapter.id > 1 ? passagesData[activeChapter.id - 2].title : '已到顶章'}
                    </button>
                    
                    <span className="text-xs font-serif-title font-bold text-stone-605">
                      {chNumeralsList[activeChapter.id]} / 共十五篇
                    </span>

                    <button
                      onClick={() => activeChapter.id < passagesData.length && setActiveChapterId(activeChapter.id + 1)}
                      disabled={activeChapter.id === passagesData.length}
                      className={`px-4 py-2 text-xs font-bold rounded-lg border transition-all ${
                        activeChapter.id === passagesData.length 
                          ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed' 
                          : 'border-stone-300 bg-[#faf8f2] text-stone-850 hover:bg-stone-100'
                      }`}
                    >
                      下一章: {activeChapter.id < passagesData.length ? passagesData[activeChapter.id].title : '已到终章'} →
                    </button>
                  </div>
                </motion.div>
              ) : (
                // === CONTINUOUS SCROLL ALL CHAPTERS MODE ===
                <motion.div
                  key="continuous"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-12"
                >
                  <div className="bg-amber-100/40 border border-amber-300 rounded-xl p-4 text-xs text-amber-900 font-serif-content flex items-center space-x-2">
                    <span className="font-bold">📜 卷轴连读模式已开启:</span>
                    <span>所有章节将连续陈列在下方。侧边栏会根据您的页面滚动进度自动高亮同步相应的章节名。</span>
                  </div>

                  {passagesData.map((ch) => (
                    <div 
                      key={ch.id} 
                      ref={el => { chapterRefs.current[ch.id] = el; }}
                      className="scroll-mt-28"
                    >
                      <ChapterViewer 
                        chapter={ch} 
                        fontSizeClass={getContentFontSizeClass()}
                        searchQuery={searchQuery}
                        highlightText={highlightText}
                        isBookmarked={readingBookmarks.includes(ch.id)}
                        toggleBookmark={() => toggleBookmark(ch.id)}
                      />
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

          </div>

        </div>

      </div>

      {/* Decorative Traditional Literature Seal and Calligraphy Footer */}
      <footer className="bg-stone-900 text-[#faf8f2] mt-16 border-t border-stone-850 py-12 px-4 relative overflow-hidden">
        {/* Transparent visual background Taiji */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-3 select-none pointer-events-none">
          <span className="font-serif-title font-bold text-[300px]">周易</span>
        </div>

        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
          
          <div className="space-y-2 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start space-x-3">
              <span className="flex items-center justify-center w-8 h-8 rounded-xs border-2 border-dashed border-red-600 bg-[#df3729] text-white font-serif-title font-bold text-lg select-none">
                研
              </span>
              <h3 className="text-xl font-serif-title font-bold tracking-widest text-[#ebdcb5]">
                易兼天下理 · 立大业于平简
              </h3>
            </div>
            <p className="text-xs text-stone-400 font-serif-content max-w-md leading-relaxed">
              古之圣贤，知崇而礼卑，崇效法天空以揽极高眼界，卑行法大泥土以施躬敬踏实。
              读“易简”而得天下之理，定位于天地之间。
            </p>
          </div>

          <div className="flex flex-col items-center md:items-end space-y-1 text-xs text-stone-500 font-mono">
            <span>易经系辞上下传 · 经典研考导读全馆 © 2026</span>
            <span>设计原则: 尊天重地 · 大道至简 · 杜绝杂乱与空浅</span>
            <div className="flex items-center space-x-2 mt-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] text-stone-400 font-serif-content">本馆所收文稿释意均为原著内容呈现</span>
            </div>
          </div>

        </div>
      </footer>
    </div>
  );
}

/**
 * High-quality sub-component representing a single Chapter viewer card
 */
interface ChapterViewerProps {
  chapter: EpicChapter;
  fontSizeClass: string;
  searchQuery: string;
  highlightText: (text: string | undefined, query: string, isDarkBg?: boolean) => React.ReactNode;
  isBookmarked: boolean;
  toggleBookmark: () => void;
}

function ChapterViewer({ 
  chapter, 
  fontSizeClass, 
  searchQuery, 
  highlightText,
  isBookmarked,
  toggleBookmark
}: ChapterViewerProps) {
  return (
    <div id={`chapter-card-${chapter.id}`} className="bg-[#fefdf9] border-2 border-[#e8dfc7] rounded-xl p-5 md:p-8 shadow-xs relative overflow-hidden transition-all duration-300">
      
      {/* Visual background seal indicating chapter count */}
      <div className="absolute right-8 top-6 select-none opacity-20 pointer-events-none text-right">
        <span className="font-serif-title font-bold text-6xl text-red-700/80 tracking-tighter">
          {chNumeralsList[chapter.id]}
        </span>
        <div className="text-[10px] text-stone-400 font-mono tracking-widest">CHAPTER {chapter.id}</div>
      </div>

      {/* Top Coordinate Info */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="text-xs bg-[#f4ebd0] border border-[#d6c79a] text-amber-900 rounded-sm px-2.5 py-0.5 font-serif-content font-bold">
          {chapter.bookChapter}
        </span>
        <span className="text-xs text-stone-400 font-mono">/</span>
        <span className="text-xs text-stone-500 font-serif-content">卦爻之交 刚柔相磨</span>
      </div>

      {/* Chapter Large Scripture Title */}
      <div className="pb-4 border-b-2 border-stone-200/80 mb-6 flex items-center justify-between">
        <h3 className="text-xl md:text-2xl font-serif-title font-bold text-stone-900 tracking-wider flex items-center">
          <BookOpen className="w-5 h-5 mr-2 text-amber-700 flex-shrink-0" />
          第 {chapter.id} 部分：《{chapter.title}》
        </h3>
        
        {/* Toggle Finished State */}
        <button
          onClick={toggleBookmark}
          className={`px-3 py-1 text-xs rounded-full flex items-center space-x-1 border transition-all ${
            isBookmarked 
              ? 'bg-amber-100 text-amber-800 border-amber-300 font-bold'
              : 'bg-stone-100 text-stone-500 border-stone-200 hover:bg-stone-200/50'
          }`}
          title="标记此章研读进度"
        >
          <CheckCircle2 className={`w-3.5 h-3.5 ${isBookmarked ? 'text-amber-800' : 'text-stone-400'}`} />
          <span>{isBookmarked ? '已通考' : '未考'}</span>
        </button>
      </div>

      {/* 🔴 Ancient Calligraphy Scripture Scroll Layout (红色朱砂双细边格) */}
      <div className="relative bg-[#fdfaf2] border-l-4 border-l-rose-700/80 p-5 md:p-6 mb-6 rounded-r-lg shadow-[0_4px_12px_rgba(139,90,43,0.03)] border border-rose-350/40">
        <div className="absolute right-3 top-3">
          <span className="text-[9px] border border-rose-200 text-rose-800 rounded-sm px-1 font-serif-title bg-rose-50 select-none">
            本经经文
          </span>
        </div>

        <h4 className="text-xs text-rose-800 font-serif-title font-bold tracking-widest mb-2 flex items-center">
          <span className="inline-block w-1.5 h-1.5 bg-rose-700 rounded-full mr-2"></span>
          【系辞原经 scripture】
        </h4>
        
        {/* Vertical text layout feel on big screen, standard beautiful wrap here */}
        <p className="text-xl md:text-2xl font-serif-title font-bold text-[#2a261f] tracking-widest md:leading-relaxed leading-relaxed font-semibold italic text-justify select-all">
          {highlightText(chapter.originalText, searchQuery)}
        </p>
      </div>

      {/* Chapter Overview Introduction Box */}
      <div className="bg-[#fcfaf4] border-l-4 border-l-stone-500/80 p-4 mb-8 rounded-r-lg text-sm leading-relaxed text-stone-700 font-serif-content space-y-1.5">
        <span className="font-bold text-stone-900 flex items-center">
          <SlidersHorizontal className="w-4 h-4 mr-1.5 text-stone-600" />
          【本段提要 / 意旨导读】
        </span>
        <p className="text-stone-700 text-base leading-relaxed break-all">
          {highlightText(chapter.introduction, searchQuery)}
        </p>
      </div>

      {/* 📜 Structured Detailed Breakdown Grid Box (No text simplified) */}
      <div className="space-y-6">
        <h4 className="text-sm font-serif-title font-bold text-stone-900 tracking-wider border-b-2 border-stone-200/50 pb-2 flex items-center">
          <Activity className="w-4 h-4 text-amber-700 mr-2" />
          【逐爻逐句 · 理性析学拆解】
        </h4>

        {chapter.breakdowns.map((br, index) => (
          <div 
            key={index}
            className="border border-[#ebdcb5] hover:border-amber-600/40 rounded-xl bg-[#faf9f4] overflow-hidden transition-all duration-200"
          >
            {/* Top segment banner representing layer depth */}
            <div className="bg-[#f3edd9] px-4 py-3 border-b border-[#ebdcb5] flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-serif-title font-bold text-stone-950 flex items-center">
                <span className="inline-block w-2.5 h-2.5 bg-amber-700 rounded-xs mr-2 border border-amber-900" />
                {highlightText(br.title, searchQuery)}
              </span>
              <span className="text-[10px] bg-stone-100 text-stone-500 rounded-sm px-1.5 font-mono">
                SEGMENT 0{index + 1}
              </span>
            </div>

            {/* Content pane inside segmented card */}
            <div className="p-4 md:p-6 space-y-4">
              
              {/* If segment has specific direct sub-phrase mentioned */}
              {br.text && (
                <div className="bg-[#ebd9cb]/30 border-l-2 border-l-amber-700 p-2.5 rounded-r-sm text-sm">
                  <span className="text-xs font-serif-title font-bold text-amber-900 tracking-wider block">【对应经句】</span>
                  <p className="font-serif-title font-bold text-stone-900 mt-0.5 tracking-wider select-all">
                    {highlightText(br.text, searchQuery)}
                  </p>
                </div>
              )}

              {/* Literal Meaning (字面释意) */}
              <div className="space-y-1">
                <span className="text-xs font-serif-title font-bold text-[#b45309] tracking-widest block">
                  【字面直译 / Plain translation】
                </span>
                <p className={`font-serif-content text-stone-850 leading-relaxed ${fontSizeClass}`}>
                  {highlightText(br.literal, searchQuery)}
                </p>
              </div>

              {/* Deeper Insights (深度内涵) */}
              <div className="space-y-2 pt-2 border-t border-stone-200">
                <span className="text-xs font-serif-title font-bold text-emerald-850 tracking-widest block flex items-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 mr-1.5"></span>
                  【天道智慧 / 深度内涵剖析】
                </span>
                
                <div className="space-y-2">
                  {br.insights.map((ins, i) => (
                    <div key={i} className="flex items-start space-x-2">
                      <ChevronRight className="w-4 h-4 text-emerald-800 mt-1 flex-shrink-0" />
                      <p className={`font-serif-content text-stone-800 leading-relaxed break-words ${fontSizeClass}`}>
                        {highlightText(ins, searchQuery)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        ))}
      </div>

      {/* 🏆 Chapter Final Summary Banner: Deep lessons */}
      <div className="mt-8 border-t-4 border-t-amber-700/80 bg-stone-900 border border-stone-800 rounded-b-xl p-5 md:p-6 relative text-[#fdf8f0] overflow-hidden">
        {/* Background visual watermarks */}
        <div className="absolute right-2 bottom-2 font-serif-title font-bold text-stone-800 text-6xl opacity-15 select-none pointer-events-none">
          明德
        </div>

        <h4 className="text-base font-serif-title font-bold text-amber-400 tracking-widest mb-4 flex items-center">
          <Sparkles className="w-4 h-4 mr-2 text-amber-400" />
          【本章全景总结 · 易道启示录】
        </h4>

        {/* Bullet points mapping */}
        <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
          {chapter.summaries.map((sum, index) => (
            <div 
              key={index} 
              className="bg-stone-800/60 p-4 rounded-lg border border-stone-750 flex items-start space-x-3 hover:bg-stone-800 transition-colors"
            >
              <div className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-900/80 border border-amber-600 text-[#fdfbf6] text-xs font-mono font-bold flex-shrink-0 mt-0.5">
                0{index + 1}
              </div>
              <p className="text-stone-300 text-sm md:text-base font-serif-content leading-relaxed break-words">
                {highlightText(sum, searchQuery, true)}
              </p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
