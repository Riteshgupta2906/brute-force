import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from "motion/react"
import { X, ChevronDown, ChevronRight, CheckCircle2, Circle, Flag, Link as LinkIcon, Plus, Save, Book, FolderPlus, FilePlus, Loader2, LayoutList, FileQuestion, PieChart, Clock, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import useStore from '../../store/useStore'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

export default function TopicModal({ setShowTopic }) {
    const { 
        questionLists, 
        toggleQuestionCompletion, 
        toggleQuestionReview,
        addTopic,
        addSubtopic,
        addQuestion,
        toggleQuestionRevised,
        reviewIntervalDays
    } = useStore();

    const [activeTab, setActiveTab] = useState('review');
    const [expandedSubtopics, setExpandedSubtopics] = useState({});
    
    // Creation State
    const [isAddingTopic, setIsAddingTopic] = useState(false);
    const [newTopicTitle, setNewTopicTitle] = useState("");

    const [addingSubtopicTo, setAddingSubtopicTo] = useState(null); // topicId
    const [newSubtopicTitle, setNewSubtopicTitle] = useState("");
    const [newSubtopicDesc, setNewSubtopicDesc] = useState("");

    const [addingQuestionTo, setAddingQuestionTo] = useState(null); // { topicId, subtopicTitle }
    const [newQuestionUrl, setNewQuestionUrl] = useState("");
    const normalizedReviewDays = Math.max(1, Number(reviewIntervalDays) || 7);

    const toggleSubtopic = (title) => {
        setExpandedSubtopics(prev => ({
            ...prev,
            [title]: !prev[title]
        }));
    };

    const calculateTopicProgress = (topic) => {
        let total = 0;
        let completed = 0;
        if (!topic.subtopics) return 0;
        topic.subtopics.forEach(sub => {
            sub.questions.forEach(q => {
                total++;
                if (q.completed) completed++;
            });
        });
        return total === 0 ? 0 : Math.round((completed / total) * 100);
    };

    const calculateSubtopicProgress = (subtopic) => {
         let total = subtopic.questions.length;
         let completed = subtopic.questions.filter(q => q.completed).length;
         return total === 0 ? 0 : Math.round((completed / total) * 100);
    }

    const handleAddTopic = () => {
        if (!newTopicTitle.trim()) return;
        addTopic(newTopicTitle);
        setNewTopicTitle("");
        setIsAddingTopic(false);
        // Switch to new tab? id would be generated in store, simplistic match here
        setTimeout(() => setActiveTab(newTopicTitle.toLowerCase().replace(/\s+/g, '-')), 100);
    };

    const handleAddSubtopic = (topicId) => {
        if (!newSubtopicTitle.trim()) return;
        addSubtopic(topicId, newSubtopicTitle, newSubtopicDesc);
        setNewSubtopicTitle("");
        setNewSubtopicDesc("");
        setAddingSubtopicTo(null);
    };

    const handleAddQuestion = (topicId, subtopicTitle) => {
        if (!newQuestionUrl.trim()) return;
        addQuestion(topicId, subtopicTitle, newQuestionUrl);
        setNewQuestionUrl("");
        setAddingQuestionTo(null);
    };

    const sortedQuestionLists = useMemo(() => {
        return questionLists.map(list => {
            const sortedSubtopics = [...(list.subtopics || [])].map(sub => {
                const sortedQuestions = [...(sub.questions || [])].sort((a, b) => {
                    if (a.completed === b.completed) return 0;
                    return a.completed ? 1 : -1;
                });
                return { ...sub, questions: sortedQuestions };
            }).sort((a, b) => {
                const aComplete = a.questions.length > 0 && a.questions.every(q => q.completed);
                const bComplete = b.questions.length > 0 && b.questions.every(q => q.completed);
                if (aComplete === bComplete) return 0;
                return aComplete ? 1 : -1;
            });
            return { ...list, subtopics: sortedSubtopics };
        });
    }, [questionLists]);

    const reviewQuestions = useMemo(() => {
        const dueQuestions = [];
        const NOW = Date.now();
        const REVIEW_WINDOW = normalizedReviewDays * 24 * 60 * 60 * 1000;
        
        questionLists.forEach(list => {
            list.subtopics?.forEach(sub => {
                sub.questions?.forEach(q => {
                    if (q.completed && q.completedAt && (NOW - q.completedAt > REVIEW_WINDOW) && !q.isRevised) {
                        dueQuestions.push({ ...q, topicId: list.id, subtopicTitle: sub.title, topicTitle: list.title });
                    }
                });
            });
        });
        return dueQuestions;
    }, [questionLists, normalizedReviewDays]);

    // Ensure we switch to 'review' if it's not in the list (handled by default value but good to be safe)
    // useEffect(() => {
    //      if (!conversationLists.find(l => l.id === activeTab) && activeTab !== 'review') setActiveTab('review');
    // }, [questionLists]);

    return (
        <AnimatePresence>
          <motion.div 
            layout
            initial={{ opacity: 0, y: 20, scale: 0.95, filter: "blur(10px)" }}
            animate={{ 
                opacity: 1, 
                y: 0, 
                scale: 1, 
                filter: "blur(0px)" 
            }}
            exit={{ opacity: 0, y: 20, scale: 0.95, filter: "blur(10px)" }}
            transition={{ type: "spring", damping: 25, stiffness: 300, layout: { duration: 0.3 } }}
            className={cn(
                "fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bottom-28 z-[10000] overflow-hidden flex flex-col bottom-24",
                "w-[900px] h-[650px]",
                "bg-black/40 backdrop-blur-3xl shadow-2xl rounded-[2rem] border border-white/20"
            )}
             style={{ border: '1px solid rgba(255, 255, 255, 0.1)' }}
          >
            {/* Header / Top Bar */}
            <div className="flex items-center justify-between p-6 pb-2 shrink-0">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-500/10 rounded-xl border border-purple-500/20">
                        <Book className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white tracking-tight font-outfit">Study Plan</h2>
                        <p className="text-xs text-white/40">Manage your topics and progress</p>
                    </div>
                </div>
                <button 
                    onClick={() => setShowTopic(false)}
                    className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Tabs Interface */}
            <Tabs 
                defaultValue={activeTab} 
                value={activeTab} 
                onValueChange={setActiveTab}
                className="flex-1 flex flex-col min-h-0"
            >
                <div className="px-6 border-b border-white/5 bg-white/5 overflow-x-auto no-scrollbar">
                    <TabsList className="bg-transparent border-0 p-0 h-auto gap-2 justify-start w-max">
                        <TabsTrigger 
                            value="review" 
                            className="relative rounded-t-lg rounded-b-none border-b-2 border-transparent px-4 py-3 data-[state=active]:bg-white/5 data-[state=active]:border-amber-400 data-[state=active]:text-amber-300 text-white/50 hover:text-white/80 hover:bg-white/5 transition-all font-medium gap-2"
                        >
                            <Clock className="w-4 h-4" />
                            To Review
                            {reviewQuestions.length > 0 && (
                                <span className="text-[10px] inline-flex items-center justify-center px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 ml-1 border border-amber-500/20">
                                    {reviewQuestions.length}
                                </span>
                            )}
                        </TabsTrigger>

                        {sortedQuestionLists.map(list => (
                            <TabsTrigger 
                                key={list.id}
                                value={list.id} 
                                className="relative rounded-t-lg rounded-b-none border-b-2 border-transparent px-4 py-3 data-[state=active]:bg-white/5 data-[state=active]:border-purple-400 data-[state=active]:text-purple-300 text-white/50 hover:text-white/80 hover:bg-white/5 transition-all font-medium gap-2"
                            >
                                {list.title}
                                <span className="text-[10px] hidden data-[state=active]:inline-block px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 ml-1">
                                    {calculateTopicProgress(list)}%
                                </span>
                            </TabsTrigger>
                        ))}
                        
                        {/* New Topic Trigger */}
                        <div className="flex items-center ml-2 py-2">
                             {isAddingTopic ? (
                                 <div className="flex items-center gap-1 bg-black/40 rounded-lg p-1 border border-white/10 animate-in fade-in slide-in-from-left-2">
                                     <input 
                                        autoFocus
                                        value={newTopicTitle}
                                        onChange={(e) => setNewTopicTitle(e.target.value)}
                                        placeholder="Topic Name..."
                                        className="bg-transparent border-none text-xs text-white placeholder:text-white/30 focus:outline-none px-2 w-32"
                                        onKeyDown={(e) => e.key === 'Enter' && handleAddTopic()}
                                     />
                                     <button onClick={handleAddTopic} className="p-1 hover:bg-green-500/20 text-green-400 rounded-md">
                                         <Save className="w-3 h-3" />
                                     </button>
                                     <button onClick={() => setIsAddingTopic(false)} className="p-1 hover:bg-red-500/20 text-red-400 rounded-md">
                                         <X className="w-3 h-3" />
                                     </button>
                                 </div>
                             ) : (
                                <button 
                                    onClick={() => setIsAddingTopic(true)}
                                    className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
                                >
                                    <Plus className="w-4 h-4" />
                                </button>
                             )}
                        </div>
                    </TabsList>
                </div>

                <div className="flex-1 overflow-hidden relative bg-black/20">
                    <TabsContent value="review" className="h-full m-0 p-0 overflow-y-auto custom-scrollbar">
                        <div className="p-6 max-w-5xl mx-auto space-y-6">
                            <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/5">
                                <div>
                                    <h1 className="text-2xl font-bold text-white mb-2 font-outfit">Spaced Repetition</h1>
                                    <p className="text-sm text-white/50">
                                        Patterns you solved over {normalizedReviewDays} day{normalizedReviewDays === 1 ? '' : 's'} ago. Revise to retain.
                                    </p>
                                </div>
                                <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
                                    <RefreshCw className="w-5 h-5 text-amber-400" />
                                </div>
                            </div>

                            {reviewQuestions.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-20 text-center text-white/30">
                                    <div className="p-4 bg-white/5 rounded-full mb-4">
                                        <CheckCircle2 className="w-8 h-8 opacity-50" />
                                    </div>
                                    <p>All caught up! No questions due for revision.</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {reviewQuestions.map((q, idx) => (
                                        <div key={idx} className="bg-black/20 backdrop-blur-md border border-white/10 rounded-xl p-4 flex items-center justify-between group hover:bg-white/5 transition-colors">
                                            <div className="flex items-center gap-4 min-w-0">
                                                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                                    <Clock className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <a href={q.url} target="_blank" rel="noreferrer" className="text-base font-medium text-white/90 hover:text-amber-300 transition-colors truncate block">
                                                        {q.title}
                                                    </a>
                                                    <div className="flex items-center gap-2 text-xs text-white/40 mt-1">
                                                        <span>{q.topicTitle}</span>
                                                        <span>•</span>
                                                        <span>{q.subtopicTitle}</span>
                                                        <span>•</span>
                                                        <span>Solved {new Date(q.completedAt).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <button 
                                                onClick={() => toggleQuestionRevised(q.topicId, q.subtopicTitle, q.id)}
                                                className="px-4 py-2 rounded-lg bg-white/5 hover:bg-green-500/20 hover:text-green-400 text-white/60 transition-all flex items-center gap-2 border border-white/5 hover:border-green-500/30 font-medium text-sm"
                                            >
                                                <CheckCircle2 className="w-4 h-4" />
                                                Mark Revised
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </TabsContent>

                    {sortedQuestionLists.map(list => (
                        <TabsContent key={list.id} value={list.id} className="h-full m-0 p-0 overflow-y-auto custom-scrollbar">
                           <div className="p-6 max-w-5xl mx-auto space-y-6">
                                
                                {/* Compact Header */}
                                <div className="flex items-center justify-between mb-2 pb-4 border-b border-white/5">
                                    <div className="flex items-center gap-6 text-sm text-white/50">
                                        <div className="flex items-center gap-2">
                                            <LayoutList className="w-4 h-4" />
                                            <span>{list.subtopics?.length || 0} Subtopics</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <FileQuestion className="w-4 h-4" />
                                            <span>{list.subtopics?.reduce((acc, sub) => acc + sub.questions.length, 0) || 0} Questions</span>
                                        </div>
                                        <div className={cn("flex items-center gap-2", calculateTopicProgress(list) === 100 ? "text-green-400" : "")}>
                                            <PieChart className="w-4 h-4" />
                                            <span>{calculateTopicProgress(list)}% Completed</span>
                                        </div>
                                    </div>
                                    
                                    {!addingSubtopicTo && (
                                        <button 
                                            onClick={() => setAddingSubtopicTo(list.id)}
                                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors flex items-center gap-2 text-xs font-medium border border-white/5"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            New Subtopic
                                        </button>
                                    )}
                                </div>

                                {/* Add Subtopic Form */}
                                {addingSubtopicTo === list.id && (
                                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 animate-in slide-in-from-top-4 fade-in">
                                        <h3 className="text-lg font-semibold text-white mb-4">New Subtopic</h3>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="text-xs text-white/50 uppercase tracking-wider mb-1.5 block">Title</label>
                                                <input 
                                                    value={newSubtopicTitle}
                                                    onChange={(e) => setNewSubtopicTitle(e.target.value)}
                                                    placeholder="e.g. Sliding Window Basics"
                                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 transition-colors"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs text-white/50 uppercase tracking-wider mb-1.5 block">Description</label>
                                                <textarea 
                                                    value={newSubtopicDesc}
                                                    onChange={(e) => setNewSubtopicDesc(e.target.value)}
                                                    placeholder="Brief description of this pattern..."
                                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 transition-colors min-h-[80px]"
                                                />
                                            </div>
                                            <div className="flex justify-end gap-3 pt-2">
                                                <button onClick={() => setAddingSubtopicTo(null)} className="px-4 py-2 rounded-xl hover:bg-white/10 text-white/60 transition-colors">Cancel</button>
                                                <button onClick={() => handleAddSubtopic(list.id)} className="px-6 py-2 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-medium transition-colors shadow-lg shadow-purple-500/20">Create Subtopic</button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Subtopics List */}
                                <div className="space-y-4">
                                    {list.subtopics?.map((subtopic, idx) => (
                                        <div key={idx} className="bg-black/20 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden hover:border-white/20 transition-colors">
                                            {/* Subtopic Header */}
                                            <div 
                                                onClick={() => toggleSubtopic(subtopic.title)}
                                                className="p-5 flex items-start justify-between cursor-pointer group bg-gradient-to-r from-transparent via-transparent to-white/[0.02]"
                                            >
                                                <div className="flex gap-4">
                                                    {/* <div className="mt-1 p-2 bg-white/5 rounded-lg border border-white/5 group-hover:border-white/10 transition-colors">
                                                        <FolderPlus className="w-5 h-5 text-purple-300/70" />
                                                    </div> */}
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-white group-hover:text-purple-200 transition-colors">{subtopic.title}</h3>
                                                        <p className={cn(
                                                            "text-sm text-white/50 mt-1 max-w-2xl leading-relaxed transition-all",
                                                            expandedSubtopics[subtopic.title] ? "" : "line-clamp-1"
                                                        )}>{subtopic.description}</p>
                                                        
                                                        <div className="flex items-center gap-4 mt-3">
                                                            <div className="flex items-center gap-3 text-xs font-medium">
                                                                <div className="flex items-center gap-1.5 text-green-400/80 bg-green-500/10 px-2.5 py-1 rounded-md border border-green-500/20">
                                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                                    <span>{subtopic.questions.filter(q => q.completed).length} / {subtopic.questions.length}</span>
                                                                </div>
                                                                
                                                                {subtopic.questions.some(q => q.review) && (
                                                                    <div className="flex items-center gap-1.5 text-amber-400/80 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-500/20">
                                                                        <Flag className="w-3 h-3" />
                                                                        <span>{subtopic.questions.filter(q => q.review).length} Flagged</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                                                <div 
                                                                    className="h-full bg-purple-500 rounded-full transition-all duration-500"
                                                                    style={{ width: `${calculateSubtopicProgress(subtopic)}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="p-2 rounded-full hover:bg-white/10 transition-colors text-white/30">
                                                     <ChevronDown className={cn("w-5 h-5 transition-transform duration-300", expandedSubtopics[subtopic.title] ? "rotate-180" : "")} />
                                                </div>
                                            </div>

                                            {/* Questions List */}
                                            <AnimatePresence>
                                                {expandedSubtopics[subtopic.title] && (
                                                    <motion.div
                                                        initial={{ height: 0 }}
                                                        animate={{ height: "auto" }}
                                                        exit={{ height: 0 }}
                                                        className="overflow-hidden border-t border-white/5 bg-black/20"
                                                    >
                                                        <div className="p-2 space-y-1">
                                                            {subtopic.questions.map((q, qIdx) => (
                                                                <div key={q.id || qIdx} 
                                                                    className={cn(
                                                                        "group flex items-center justify-between p-3 rounded-xl transition-all border",
                                                                        q.review 
                                                                            ? "bg-amber-500/5 border-amber-500/20 hover:bg-amber-500/10" 
                                                                            : q.completed
                                                                                ? "bg-black/20 border-white/5 hover:bg-white/5 opacity-60 hover:opacity-100"
                                                                                : "bg-transparent border-transparent hover:bg-white/5 border-white/5"
                                                                    )}
                                                                >
                                                                    <div className="flex items-center gap-4 flex-1 min-w-0">
                                                                        <button 
                                                                            onClick={() => toggleQuestionCompletion(list.id, subtopic.title, q.id)}
                                                                            className={cn(
                                                                                "w-5 h-5 rounded-md border flex items-center justify-center transition-all shrink-0",
                                                                                q.completed 
                                                                                    ? "bg-green-500/20 border-green-500/50 text-green-400" 
                                                                                    : "border-white/20 text-transparent hover:border-white/40"
                                                                            )}
                                                                        >
                                                                            {q.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                                                                        </button>
                                                                        
                                                                        <div className="flex flex-col truncate flex-1">
                                                                            <a 
                                                                                href={q.url} 
                                                                                target="_blank" 
                                                                                rel="noreferrer"
                                                                                className={cn(
                                                                                    "text-sm font-medium transition-colors truncate flex items-center gap-2",
                                                                                    q.completed ? "text-white/40 line-through decoration-white/20" : "text-white/90 hover:text-purple-300",
                                                                                    q.review && !q.completed && "text-amber-200"
                                                                                )}
                                                                            >
                                                                                {q.title}
                                                                                {q.isKey && <span className="p-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/20 ml-2">KEY</span>}
                                                                                {q.review && <Flag className="w-3 h-3 text-amber-500 fill-amber-500/20" />}
                                                                            </a>
                                                                        </div>
                                                                    </div>

                                                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                         <TooltipProvider>
                                                                            <Tooltip>
                                                                                <TooltipTrigger asChild>
                                                                                    <button 
                                                                                        onClick={() => toggleQuestionReview(list.id, subtopic.title, q.id)}
                                                                                        className={cn(
                                                                                            "p-2 rounded-lg transition-colors",
                                                                                            q.review ? "text-amber-400 bg-amber-500/10 hover:bg-amber-500/20" : "text-white/30 hover:text-white hover:bg-white/10"
                                                                                        )}
                                                                                    >
                                                                                        <Flag className={cn("w-4 h-4", q.review && "fill-current")} />
                                                                                    </button>
                                                                                </TooltipTrigger>
                                                                                <TooltipContent><p>{q.review ? "Unflag" : "Flag for Review"}</p></TooltipContent>
                                                                            </Tooltip>
                                                                         </TooltipProvider>

                                                                         <a 
                                                                             href={q.url} 
                                                                             target="_blank" 
                                                                             rel="noreferrer"
                                                                             className="p-2 rounded-lg text-white/30 hover:text-white hover:bg-white/10 transition-colors"
                                                                         >
                                                                             <LinkIcon className="w-4 h-4" />
                                                                         </a>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                            
                                                            {/* Add Question UI */}
                                                            <div className="pt-2 px-2 pb-2">
                                                                {addingQuestionTo?.subtopicTitle === subtopic.title ? (
                                                                     <div className="flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
                                                                         <LinkIcon className="w-4 h-4 text-white/30" />
                                                                         <input 
                                                                            autoFocus
                                                                            value={newQuestionUrl}
                                                                            onChange={(e) => setNewQuestionUrl(e.target.value)}
                                                                            placeholder="Paste LeetCode URL..."
                                                                            className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50"
                                                                            onKeyDown={(e) => e.key === 'Enter' && handleAddQuestion(list.id, subtopic.title)}
                                                                         />
                                                                         <button 
                                                                            onClick={() => handleAddQuestion(list.id, subtopic.title)}
                                                                            className="p-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors"
                                                                         >
                                                                             <Plus className="w-4 h-4" />
                                                                         </button>
                                                                         <button 
                                                                            onClick={() => setAddingQuestionTo(null)}
                                                                            className="p-2 hover:bg-white/10 text-white/50 hover:text-white rounded-lg transition-colors"
                                                                         >
                                                                             <X className="w-4 h-4" />
                                                                         </button>
                                                                     </div>
                                                                ) : (
                                                                    <button 
                                                                        onClick={() => setAddingQuestionTo({ topicId: list.id, subtopicTitle: subtopic.title })}
                                                                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-white/30 hover:text-purple-300 transition-colors hover:bg-purple-500/5 rounded-lg w-full"
                                                                    >
                                                                        <FilePlus className="w-3.5 h-3.5" />
                                                                        Add Question URL
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    ))}
                                </div>
                                
                                {list.subtopics?.length === 0 && !addingSubtopicTo && (
                                     <div className="flex flex-col items-center justify-center py-20 text-center">
                                         <div className="p-4 bg-white/5 rounded-full mb-4">
                                            <FolderPlus className="w-8 h-8 text-white/20" />
                                         </div>
                                         <h3 className="text-lg font-medium text-white mb-2">No Subtopics Yet</h3>
                                         <p className="text-white/40 max-w-sm mb-6">Create a subtopic to start adding questions to this pattern.</p>
                                         <button 
                                            onClick={() => setAddingSubtopicTo(list.id)}
                                            className="px-6 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-medium transition-colors shadow-lg shadow-purple-500/20"
                                         >
                                             Create First Subtopic
                                         </button>
                                     </div>
                                )}
                           </div>
                        </TabsContent>
                    ))}
                </div>
            </Tabs>
          </motion.div>
        </AnimatePresence>
    )
}
