import { X, Clock, Database, CheckCircle2, Lock, Code2, Globe, ChevronRight, Minimize2, Maximize2, Loader2, ArrowRight, Sparkles, Zap, BrainCircuit, BookOpen, Cloud } from 'lucide-react'
import { motion, AnimatePresence } from "motion/react"
import { cn } from '@/lib/utils'
import { useState, useEffect } from 'react'
import useStore from '../../store/useStore'
import { requestSolutions } from '../../content/messageListener'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function QuestionModal({setShowQuestion, questionData}) {
    const { userSolutions, problemSolutions, fetchProblemSolutions, cloudSolutions, fetchCloudSolutions } = useStore();
    const [isExpanded, setIsExpanded] = useState(false);
    
    // Solutions logic (only active when expanded or pre-fetching)
    const [selectedSource, setSelectedSource] = useState('user'); // 'user' | 'problem' | 'cloud'
    const [selectedLang, setSelectedLang] = useState(null);
    const [selectedVersion, setSelectedVersion] = useState(null);

    // Complexity logic
    const { fetchComplexity, complexityCache, analyzingComplexity } = useStore();
    
    // Data handling
    const currentUserSolutions = questionData?.questionId ? userSolutions[questionData.questionId] : null;
    const currentProblemSolutions = questionData?.questionId ? problemSolutions[questionData.questionId] : null;
    const currentCloudSolutions = questionData?.questionId ? cloudSolutions[questionData.questionId] : null;
    
    // Active solutions derived state
    const activeSolutions = selectedSource === 'user'
      ? currentUserSolutions
      : selectedSource === 'problem'
        ? currentProblemSolutions
        : currentCloudSolutions;

    const activeCloudVersions = selectedLang && currentCloudSolutions?.[selectedLang]
      ? currentCloudSolutions[selectedLang]
      : [];

    const getSelectedCloudCode = () => {
        if (selectedSource !== 'cloud' || !selectedLang) return null;
        const versions = currentCloudSolutions?.[selectedLang] || [];
        const match = versions.find(item => item.version === selectedVersion) || versions[0];
        return match?.code || null;
    };

    // Determine active code to analyze
    const activeCode = selectedSource === 'cloud'
        ? getSelectedCloudCode()
        : selectedLang && activeSolutions ? (activeSolutions[selectedLang]?.code || activeSolutions[selectedLang]) : null;
    
    // Hash helper
    const getCodeHash = (str) => str ? str.split('').reduce((a,b)=>{a=((a<<5)-a)+b.charCodeAt(0);return a&a},0) : 0;
    
    // Check cache
    const cacheKey = questionData?.questionId && selectedLang && activeCode 
        ? `${questionData.questionId}-${selectedLang}-${getCodeHash(activeCode)}` 
        : null;
        
    const cachedComplexity = cacheKey ? complexityCache[cacheKey] : null;

    // Trigger analysis
    useEffect(() => {
        if (questionData?.questionId && activeCode && selectedLang && !cachedComplexity && !analyzingComplexity) {
            fetchComplexity(questionData.questionId, activeCode, selectedLang);
        }
    }, [questionData, activeCode, selectedLang, cachedComplexity, analyzingComplexity, fetchComplexity]);


    // Helper to get formatted or default complexity
    const getTimeComplexity = () => {
        if (analyzingComplexity && !cachedComplexity) return <Loader2 className="w-5 h-5 animate-spin text-white/50" />;
        return (cachedComplexity?.timeComplexity || questionData?.timeComplexity || "O(n)").toUpperCase(); 
    };
    
    const getSpaceComplexity = () => {
        if (analyzingComplexity && !cachedComplexity) return <Loader2 className="w-5 h-5 animate-spin text-white/50" />;
        return (cachedComplexity?.spaceComplexity || questionData?.spaceComplexity || "O(1)").toUpperCase(); 
    };
    
    const getTimeReason = () => cachedComplexity?.timeComplexityExplanation || "Derived from loop structure";
    const getSpaceReason = () => cachedComplexity?.spaceComplexityExplanation || "Based on auxiliary allocation";
    const getAlternative = () => cachedComplexity?.alternativeApproach || null;

    useEffect(() => {
        if (questionData?.questionId && isExpanded) {
            requestSolutions(questionData.questionId);
            fetchProblemSolutions(questionData.questionId);
            fetchCloudSolutions(questionData.questionId);
        }
    }, [questionData, fetchProblemSolutions, fetchCloudSolutions, isExpanded]);

    // Auto-select logic for solutions
    useEffect(() => {
        if (selectedSource === 'user' && (!currentUserSolutions || Object.keys(currentUserSolutions).length === 0)) {
            if (currentCloudSolutions && Object.keys(currentCloudSolutions).length > 0) {
                setSelectedSource('cloud');
            } else if (currentProblemSolutions && Object.keys(currentProblemSolutions).length > 0) {
                setSelectedSource('problem');
            }
        }
    }, [selectedSource, currentUserSolutions, currentCloudSolutions, currentProblemSolutions]);

    useEffect(() => {
        if (!activeSolutions || Object.keys(activeSolutions).length === 0) {
            setSelectedLang(null);
            return;
        }

        if (!selectedLang || !activeSolutions[selectedLang]) {
            setSelectedLang(Object.keys(activeSolutions)[0]);
        }
    }, [activeSolutions, selectedLang]);

    useEffect(() => {
        if (selectedSource !== 'cloud') {
            setSelectedVersion(null);
            return;
        }

        if (activeCloudVersions.length === 0) {
            setSelectedVersion(null);
            return;
        }

        if (!selectedVersion || !activeCloudVersions.find(item => item.version === selectedVersion)) {
            setSelectedVersion(activeCloudVersions[0].version);
        }
    }, [selectedSource, activeCloudVersions, selectedVersion]);

    const formatSubmittedAt = (value) => {
        if (!value) return '';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleString();
    };

    return (
        <AnimatePresence mode="popLayout">
          <motion.div 
            layout
            initial={{ opacity: 0, y: 100, scale: 0.9, filter: "blur(10px)" }}
            animate={{ 
                opacity: 1, 
                y: 0, 
                scale: 1, 
                filter: "blur(0px)",
                width: isExpanded ? 900 : 400,
                height: isExpanded ? 600 : 'auto'
            }}
            exit={{ opacity: 0, y: 100, scale: 0.9, filter: "blur(10px)" }}
            transition={{ type: "spring", damping: 25, stiffness: 300, layout: { duration: 0.3 } }}
            className={cn(
                "fixed bottom-24 left-1/2 -translate-x-1/2 z-[10000] overflow-hidden flex flex-col",
                "bg-black/40 backdrop-blur-3xl shadow-2xl rounded-[2rem] border border-white/20"
            )}
             style={{ border: '1px solid rgba(255, 255, 255, 0.1)' }}
          >
            {/* Header */}
            <motion.div layout="position" className="p-6 pb-4 flex justify-between items-start shrink-0">
                <div className="flex-1 min-w-0 mr-4">
                   <h2 className="text-xl font-bold text-white tracking-tight leading-tight truncate font-outfit">
                    {questionData.title}
                   </h2>
                   <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className={cn(
                            "text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                            questionData?.difficulty === 'Easy' ? "bg-green-500/10 text-green-400 border-green-500/20" :
                            questionData?.difficulty === 'Medium' ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" :
                            "bg-red-500/10 text-red-400 border-red-500/20"
                        )}>
                            {questionData?.difficulty || 'Unknown'}
                        </span>
                        
                        {!isExpanded && getAlternative() && (
                             <motion.div 
                                initial={{ opacity: 0, scale: 0.8 }} 
                                animate={{ opacity: 1, scale: 1 }}
                                className="flex items-center gap-1 text-[10px] font-medium text-emerald-300 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20"
                            >
                                <Sparkles className="w-3 h-3" />
                                <span>Optimization Available</span>
                            </motion.div>
                        )}
                   </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {isExpanded && (
                        <button 
                            onClick={() => setIsExpanded(false)}
                            className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white"
                        >
                            <Minimize2 className="w-4 h-4" />
                        </button>
                    )}
                    <button 
                        onClick={() => setShowQuestion(false)}
                        className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </motion.div>

            {/* Content Container */}
            <div className="p-6 pt-0 flex-1 min-h-0 flex flex-col overflow-y-auto custom-scrollbar">
               
               {/* COLLAPSED VIEW */}
               {!isExpanded && (
                 <motion.div 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    exit={{ opacity: 0, height: 0 }}
                 >
                     <div className="grid grid-cols-2 gap-3 mb-4">
                         {/* Time Complexity Mini */}
                         <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex flex-col items-center justify-center text-center">
                             <Clock className="w-5 h-5 text-blue-300 mb-2" />
                             <div className="text-lg font-mono font-bold text-white">{getTimeComplexity()}</div>
                             <div className="text-[10px] text-white/40">Time</div>
                         </div>
                         {/* Space Complexity Mini */}
                         <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex flex-col items-center justify-center text-center">
                             <Database className="w-5 h-5 text-purple-300 mb-2" />
                             <div className="text-lg font-mono font-bold text-white">{getSpaceComplexity()}</div>
                             <div className="text-[10px] text-white/40">Space</div>
                         </div>
                     </div>
                     
                     <button 
                        onClick={() => setIsExpanded(true)}
                        className="w-full group bg-white/10 hover:bg-white/20 border border-white/5 rounded-xl p-3 flex items-center justify-center gap-2 transition-all"
                    >
                        <span className="text-sm font-semibold text-white/90">View Explanation & Solution</span>
                        <ArrowRight className="w-4 h-4 text-white/60 group-hover:translate-x-1 transition-transform" />
                    </button>
                 </motion.div>
               )}

               {/* EXPANDED VIEW */}
               {isExpanded && (
                 <motion.div
                    className="flex-1 flex flex-col min-h-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                 >
                     <Tabs defaultValue="explanation" className="flex-1 flex flex-col min-h-0">
                        <div className="flex justify-center mb-4">
                            <TabsList className="bg-transparent border-0 p-0 gap-6">
                                <TabsTrigger 
                                    value="explanation" 
                                    className="flex gap-2 rounded-none border-b-2 border-transparent px-4 py-2 data-[state=active]:bg-transparent data-[state=active]:border-blue-400 data-[state=active]:text-blue-400 text-white/50 hover:text-white/80 transition-all font-medium"
                                >
                                    <BookOpen className="w-4 h-4" />
                                    Explanation
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="solution" 
                                    className="flex gap-2 rounded-none border-b-2 border-transparent px-4 py-2 data-[state=active]:bg-transparent data-[state=active]:border-blue-400 data-[state=active]:text-blue-400 text-white/50 hover:text-white/80 transition-all font-medium"
                                >
                                    <Code2 className="w-4 h-4" />
                                    Solution
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <TabsContent value="explanation" className="flex-1 min-h-0 overflow-y-auto pr-2 custom-scrollbar space-y-4">
                            {/* Complexity Detailed */}
                            <div className="grid grid-cols-2 gap-4">
                               <div className="bg-gradient-to-br from-blue-500/10 to-transparent p-4 rounded-xl border border-blue-500/20">
                                    <div className="flex items-center gap-2 mb-2 text-blue-300">
                                        <Clock className="w-4 h-4" />
                                        <span className="text-sm font-semibold">Time Complexity</span>
                                    </div>
                                    <div className="text-3xl font-mono font-bold text-white mb-2">{getTimeComplexity()}</div>
                                    <p className="text-xs text-white/60 leading-relaxed text-justify">{getTimeReason()}</p>
                               </div>
                               <div className="bg-gradient-to-br from-purple-500/10 to-transparent p-4 rounded-xl border border-purple-500/20">
                                    <div className="flex items-center gap-2 mb-2 text-purple-300">
                                        <Database className="w-4 h-4" />
                                        <span className="text-sm font-semibold">Space Complexity</span>
                                    </div>
                                    <div className="text-3xl font-mono font-bold text-white mb-2">{getSpaceComplexity()}</div>
                                    <p className="text-xs text-white/60 leading-relaxed text-justify">{getSpaceReason()}</p>
                               </div>
                            </div>

                            {/* Alternative Approach */}
                            {getAlternative() ? (
                                <div className="bg-emerald-900/10 border border-emerald-500/20 rounded-2xl p-5 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-4 opacity-5">
                                        <Sparkles className="w-32 h-32 text-emerald-400" />
                                    </div>
                                    
                                    <div className="relative z-10">
                                        <div className="flex items-center gap-2 mb-3">
                                            <div className="p-1.5 bg-emerald-500/20 rounded-lg">
                                                <Zap className="w-4 h-4 text-emerald-400" />
                                            </div>
                                            <h3 className="text-base font-semibold text-emerald-100">{getAlternative().name}</h3>
                                        </div>
                                        
                                        <p className="text-sm text-emerald-100/70 mb-4 leading-relaxed">
                                            {getAlternative().description}
                                        </p>
                                        
                                        <div className="flex gap-4 mb-4">
                                            <div className="flex items-center gap-2 text-xs font-mono text-emerald-200/80 bg-emerald-500/10 px-3 py-1.5 rounded-md border border-emerald-500/20">
                                                <Clock className="w-3 h-3" />
                                                {getAlternative().timeComplexity?.toUpperCase()}
                                            </div>
                                            <div className="flex items-center gap-2 text-xs font-mono text-emerald-200/80 bg-emerald-500/10 px-3 py-1.5 rounded-md border border-emerald-500/20">
                                                <Database className="w-3 h-3" />
                                                {getAlternative().spaceComplexity?.toUpperCase()}
                                            </div>
                                        </div>
                                        
                                        {getAlternative().explanation && (
                                            <div className="p-3 bg-emerald-500/5 rounded-lg border border-emerald-500/10 text-xs text-emerald-200/60 italic">
                                                "{getAlternative().explanation}"
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center p-8 bg-white/5 rounded-2xl border border-white/5 border-dashed text-center">
                                    <Sparkles className="w-8 h-8 text-white/20 mb-2" />
                                    <p className="text-sm text-white/40">No alternative approach found yet.</p>
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="solution" className="flex-1 min-h-0 flex flex-col bg-black/20 rounded-2xl border border-white/5 overflow-hidden">
                             {/* Toolbar */}
                             <div className="flex items-center justify-between p-3 border-b border-white/5 bg-white/5">
                                 <div className="flex gap-1 p-1 bg-black/20 rounded-lg">
                                     <button
                                         onClick={() => setSelectedSource('user')}
                                         className={cn(
                                             "px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-2",
                                             selectedSource === 'user' 
                                                 ? "bg-white/10 text-white shadow-sm" 
                                                 : "text-white/50 hover:text-white/70"
                                         )}
                                     >
                                         <Code2 className="w-3.5 h-3.5" />
                                         My Solution
                                     </button>
                                     <button
                                         onClick={() => setSelectedSource('problem')}
                                         className={cn(
                                             "px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-2",
                                             selectedSource === 'problem' 
                                                 ? "bg-white/10 text-white shadow-sm" 
                                                 : "text-white/50 hover:text-white/70"
                                         )}
                                     >
                                         <Globe className="w-3.5 h-3.5" />
                                         External
                                     </button>
                                     <button
                                         onClick={() => setSelectedSource('cloud')}
                                         className={cn(
                                             "px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-2",
                                             selectedSource === 'cloud'
                                                 ? "bg-white/10 text-white shadow-sm"
                                                 : "text-white/50 hover:text-white/70"
                                         )}
                                     >
                                         <Cloud className="w-3.5 h-3.5" />
                                         Cloud
                                     </button>
                                 </div>
     
                                 {/* Language Selector */}
                                 <div className="flex gap-1 overflow-x-auto no-scrollbar max-w-[300px]">
                                     {activeSolutions && Object.keys(activeSolutions).map(lang => (
                                         <button
                                             key={lang}
                                             onClick={() => setSelectedLang(lang)}
                                             className={cn(
                                                 "px-3 py-1 rounded-full text-xs font-medium transition-all border whitespace-nowrap",
                                                 selectedLang === lang 
                                                 ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' 
                                                 : 'bg-transparent text-white/40 hover:text-white/60 border-transparent'
                                             )}
                                         >
                                             {lang}
                                         </button>
                                     ))}
                                 </div>

                                 {selectedSource === 'cloud' && activeCloudVersions.length > 0 && (
                                     <div className="flex items-center gap-2 ml-3">
                                         <span className="text-[10px] text-white/40 uppercase tracking-wide">Version</span>
                                         <select
                                             value={selectedVersion || ''}
                                             onChange={(e) => setSelectedVersion(e.target.value)}
                                             className="bg-black/40 border border-white/10 text-white text-xs rounded-md px-2 py-1 focus:outline-none"
                                         >
                                             {activeCloudVersions.map((item) => (
                                                 <option key={item.version} value={item.version}>
                                                     {item.version}{item.submitted_at ? ` - ${formatSubmittedAt(item.submitted_at)}` : ''}
                                                 </option>
                                             ))}
                                         </select>
                                     </div>
                                 )}
                            </div>
     
                            {/* Code Editor Area */}
                            <div className="flex-1 overflow-hidden relative group">
                                 {selectedSource === 'cloud' ? (
                                     getSelectedCloudCode() ? (
                                         <pre className="w-full h-full p-6 text-sm font-mono overflow-auto text-gray-300 leading-relaxed scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                                             {getSelectedCloudCode()}
                                         </pre>
                                     ) : (
                                         <div className="absolute inset-0 flex flex-col items-center justify-center text-white/30">
                                             <BrainCircuit className="w-12 h-12 opacity-20 mb-4" />
                                             <p className="text-sm">No cloud solution found</p>
                                         </div>
                                     )
                                 ) : selectedLang && activeSolutions && activeSolutions[selectedLang] ? (
                                     <pre className="w-full h-full p-6 text-sm font-mono overflow-auto text-gray-300 leading-relaxed scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                                         {activeSolutions[selectedLang].code || activeSolutions[selectedLang]}
                                     </pre>
                                 ) : (
                                     <div className="absolute inset-0 flex flex-col items-center justify-center text-white/30">
                                         <BrainCircuit className="w-12 h-12 opacity-20 mb-4" />
                                         <p className="text-sm">Select a language to view solution</p>
                                     </div>
                                 )}
                            </div>
                        </TabsContent>
                     </Tabs>
                 </motion.div>
               )}

            </div>
          </motion.div>
        </AnimatePresence>
    );
}
