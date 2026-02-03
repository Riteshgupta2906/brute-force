import React, { useEffect, useMemo } from 'react'
import { Code, Lightbulb, Sparkles, X, Play, Loader2, Smile, Frown, List, MessageSquare, Settings, CloudUpload } from 'lucide-react'
import { Dock, DockIcon } from '@/components/ui/dock'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { AnimatePresence } from "motion/react"
import { cn } from "@/lib/utils" // Import cn utility
import QuestionModal from "./dock-items/Question-Modal"
import TopicModal from "./dock-items/Topic-Modal"
import SettingsModal from "./dock-items/Settings-Modal"
import CloudSolutionModal from "./dock-items/CloudSolutionModal"
import useStore from '../store/useStore'
import useChatStore from '../store/chatStore'
import useKeysStore from '../store/keysStore'
import { requestSolutions } from '../content/messageListener'


import FireworksOverlay from './FireworksOverlay'
import IconOverlay from './IconOverlay'

export default function FloatingButton() {
  const { 
    question,
    cloudSolutions,
    userSolutions,
    supabase,
    ui: { showHint, showQuestionModal, showTopicModal, showSettingsModal, showCloudSolutionModal, currentHintIndex, dockPosition },
    toggleHint,
    toggleQuestionModal,
    toggleTopicModal,
    toggleSettingsModal,
    toggleCloudSolutionModal,
    setHintIndex,
    fetchCloudSolutions,
    runStatus,
    runResult,
    submissionStatus,
    submissionResult
  } = useStore()

  const { toggleChat, setCurrentQuestion } = useChatStore()
  const { supabaseAnonKey } = useKeysStore()

  const [showFireworks, setShowFireworks] = React.useState(false);
  const [showIconOverlay, setShowIconOverlay] = React.useState(false);
  const [currentIcon, setCurrentIcon] = React.useState(null);
  const [currentIconColor, setCurrentIconColor] = React.useState(null);
  const [showNotSavedNotice, setShowNotSavedNotice] = React.useState(false);
  const [cloudFetchStatus, setCloudFetchStatus] = React.useState('idle');
  const cloudFetchInFlightRef = React.useRef(false);


  useEffect(() => {
    if (runStatus === 'SUCCESS' && runResult) {
       if (runResult.run_success && runResult.correct_answer) {
           setCurrentIcon(<Smile className="w-32 h-32" />);
           setCurrentIconColor('#4ade80'); // green-400
           setShowIconOverlay(true);
       } else {
           setCurrentIcon(<Frown className="w-32 h-32" />);
           setCurrentIconColor('#f87171'); // red-400
           setShowIconOverlay(true);
       }
    }
  }, [runStatus, runResult]);

  useEffect(() => {
    if (submissionStatus === 'SUCCESS' && submissionResult) {
       // Check if accepted
       if (submissionResult.status_msg === 'Accepted') {
          setShowFireworks(true);
       } else {
          setCurrentIcon(<Frown className="w-32 h-32" />);
          setCurrentIconColor('#f87171'); // red-400
          setShowIconOverlay(true);
       }
    }
  }, [submissionStatus, submissionResult]);


  // Sync Question Context to Chat Store
  useEffect(() => {
    if (question && question.questionId) {
        // Try to grab code if available immediately, otherwise it will be grabbed on chat open/send if we implement that logic
        // For now, just setting static context
        const codeEditor = document.querySelector('.view-lines') || 
                          document.querySelector('[class*="monaco"]');
        const currentCode = codeEditor ? codeEditor.textContent : '';

        setCurrentQuestion(question.questionId, {
            title: question.title,
            description: question.content, // HTML/Markdown description
            userCode: currentCode,
            language: 'javascript', // TODO: detect language
            solution: null // We could fetch this if we have it
        });
    }
  }, [question, setCurrentQuestion]);
  
  // Request initial data from inject script on mount (just in case)
  useEffect(() => {
    window.postMessage({ type: 'LEETCODE_AI_REQUEST_QUESTION_DATA' }, '*');
    // Storage load is handled by persist middleware automatically
  }, []);

  useEffect(() => {
    if (question?.questionId) {
      requestSolutions(question.questionId);
    }
  }, [question?.questionId]);

  useEffect(() => {
    if (!question?.questionId) return;
    if (!supabase?.enabled) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      requestSolutions(question.questionId);
    }, 4000);

    return () => window.clearInterval(interval);
  }, [question?.questionId, supabase?.enabled]);

  const refreshCloudSolutions = React.useCallback(async (questionId) => {
    if (!questionId || typeof fetchCloudSolutions !== 'function') return null;
    if (!supabase?.enabled) return null;
    if (cloudFetchInFlightRef.current) return null;

    cloudFetchInFlightRef.current = true;
    setCloudFetchStatus('loading');
    try {
      await fetchCloudSolutions(questionId);
    } finally {
      cloudFetchInFlightRef.current = false;
      setCloudFetchStatus('idle');
    }

    return useStore.getState().cloudSolutions?.[questionId] ?? null;
  }, [fetchCloudSolutions, supabase?.enabled]);

  useEffect(() => {
    if (!question?.questionId) return;
    if (!supabase?.enabled) return;
    if (!supabase?.url || !supabaseAnonKey) return;

    const existing = cloudSolutions?.[question.questionId];
    // `undefined` means we've never fetched for this question (empty object means fetched but no rows).
    if (existing !== undefined) return;

    refreshCloudSolutions(question.questionId);
  }, [question?.questionId, supabase?.enabled, supabase?.url, supabase?.table, supabaseAnonKey, cloudSolutions, refreshCloudSolutions]);

  const handleGetHint = () => {
    if (!question) {
      alert('Question data not loaded yet. Please wait...');
      return;
    }
    
    if (!question.hints || question.hints.length === 0) {
      alert('No hints available for this problem.');
      return;
    }
    
    toggleHint(true);
  }

  const handleShowQuestion = () => {
    if (!question) {
      alert('Question data not loaded yet. Please wait...');
      return;
    }
    toggleQuestionModal(true);
  }

  const handleNextHint = () => {
    if (currentHintIndex < question.hints.length - 1) {
      setHintIndex(currentHintIndex + 1);
    }
  }

  const handlePrevHint = () => {
    if (currentHintIndex > 0) {
      setHintIndex(currentHintIndex - 1);
    }
  }

  const handleShowTopics = () => {
    toggleTopicModal(true);
  }

  const handleAnalyzeCode = () => {
    console.log('[LeetCode AI] Analyzing code...')
    
    if (runResult) {
        console.log('Using last run result for analysis:', runResult);
        alert(`Last Run Result Analysis:\nStatus: ${runResult.status_msg}\nRuntime: ${runResult.status_runtime}\nMemory: ${runResult.status_memory}`);
        return;
    }

    // Try to get code from editor
    const codeEditor = document.querySelector('.view-lines') || 
                      document.querySelector('[class*="monaco"]');
    
    if (codeEditor) {
      const code = codeEditor.textContent;
      console.log('Code to analyze:', code);
      // TODO: Send to AI for analysis
      alert('Code analysis feature coming soon!');
    } else {
      alert('Could not find code editor');
    }
  }

  const handleRunCode = () => {
    console.log('[LeetCode AI] Running code...')
    const runButton = document.querySelector('[data-e2e-locator="console-run-button"]');
    if (runButton) {
      runButton.click();
    } else {
      console.warn('[LeetCode AI] Run button not found');
      alert('Could not find the Run button on the page.');
    }
  }

  const getDifficultyColor = (difficulty) => {
    switch(difficulty?.toLowerCase()) {
      case 'easy': return 'text-green-400';
      case 'medium': return 'text-yellow-400';
      case 'hard': return 'text-red-400';
      default: return 'text-gray-400';
    }
  }

  const { hasCloudSolution, hasUnsavedLocalChanges } = useMemo(() => {
    const currentCloudSolutions = question?.questionId ? cloudSolutions?.[question.questionId] : null;
    const currentUserSolutions = question?.questionId ? userSolutions?.[question.questionId] : null;

    const hasCloud = Boolean(currentCloudSolutions && Object.keys(currentCloudSolutions).length > 0);
    const hasLocal = Boolean(currentUserSolutions && Object.keys(currentUserSolutions).length > 0);

    if (!hasCloud || !hasLocal) {
      return { hasCloudSolution: hasCloud, hasUnsavedLocalChanges: false };
    }

    const normalizeCode = (code) => (code || '').replace(/\r\n/g, '\n').trim();

    const cloudCodeSets = Object.entries(currentCloudSolutions).reduce((acc, [lang, versions]) => {
      const set = new Set();
      (versions || []).forEach((entry) => {
        const normalized = normalizeCode(entry?.code);
        if (normalized) set.add(normalized);
      });
      if (set.size > 0) acc[lang] = set;
      return acc;
    }, {});

    const unsaved = Object.entries(currentUserSolutions).some(([lang, value]) => {
      const localCode = typeof value === 'string' ? value : value?.code;
      const normalizedLocal = normalizeCode(localCode);
      if (!normalizedLocal) return false;
      const cloudSet = cloudCodeSets[lang];
      if (!cloudSet) return true;
      return !cloudSet.has(normalizedLocal);
    });

    return { hasCloudSolution: hasCloud, hasUnsavedLocalChanges: unsaved };
  }, [question?.questionId, cloudSolutions, userSolutions]);

  const getSyncIndicator = () => {
    const cloudFetchedForQuestion = question?.questionId
      ? cloudSolutions?.[question.questionId] !== undefined
      : false;

    if (
      supabase?.enabled &&
      question?.questionId &&
      !cloudFetchedForQuestion &&
      cloudFetchStatus === 'loading'
    ) {
      return {
        icon: <Loader2 className="w-5 h-5 animate-spin text-white/60" />,
        label: 'Checking Cloud',
        hasCloudSolution: false
      };
    }

    if (hasCloudSolution && hasUnsavedLocalChanges) {
      return {
        icon: <CloudUpload className="w-5 h-5 text-amber-400" />,
        label: 'Unsaved Changes',
        hasCloudSolution: true
      };
    }

    if (hasCloudSolution) {
      return {
        icon: <CloudUpload className="w-5 h-5 text-emerald-400" />,
        label: 'Saved to Cloud',
        hasCloudSolution: true
      };
    }

    return {
      icon: <X className="w-5 h-5 text-red-400" />,
      label: 'Not Saved',
      hasCloudSolution: false
    };
  };

  const handleCloudIndicatorClick = async () => {
    if (!question?.questionId) return;
    if (cloudFetchStatus === 'loading') return;

    if (syncIndicator.hasCloudSolution) {
      toggleCloudSolutionModal(true);
      fetchCloudSolutions?.(question.questionId);
      return;
    }

    const refreshed = await refreshCloudSolutions(question.questionId);
    const hasCloudNow = Boolean(refreshed && Object.keys(refreshed).length > 0);

    if (hasCloudNow) {
      toggleCloudSolutionModal(true);
      return;
    }

    setShowNotSavedNotice(true);
    setTimeout(() => setShowNotSavedNotice(false), 2400);
  };

  const getNoticePositionClass = () => {
    if (dockPosition === 'bottom-left') return 'left-4';
    if (dockPosition === 'bottom-right') return 'right-4';
    return 'left-1/2 -translate-x-1/2';
  };

  // Helper to safely parse stats
  const getStats = () => {
    if (!question?.stats) return null;
    
    // If it's already an object, return it
    if (typeof question.stats === 'object') {
      return question.stats;
    }
    
    // If it's a string, try to parse it
    if (typeof question.stats === 'string') {
      try {
        return JSON.parse(question.stats);
      } catch (e) {
        console.error('Failed to parse stats:', e);
        return null;
      }
    }
    
    return null;
  }

  // Helper to safely parse similar questions
  const getSimilarQuestions = () => {
    if (!question?.similarQuestions) return [];
    
    // If it's already an array, return it
    if (Array.isArray(question.similarQuestions)) {
      return question.similarQuestions;
    }
    
    // If it's a string, try to parse it
    if (typeof question.similarQuestions === 'string') {
      try {
        return JSON.parse(question.similarQuestions);
      } catch (e) {
        console.error('Failed to parse similarQuestions:', e);
        return [];
      }
    }
    
    return [];
  }

  const syncIndicator = getSyncIndicator();

  return (
    <>
      <FireworksOverlay 
          active={showFireworks} 
          onComplete={() => setShowFireworks(false)} 
      />

      <IconOverlay
          active={showIconOverlay}
          icon={currentIcon}
          color={currentIconColor}
          onComplete={() => setShowIconOverlay(false)}
      />

      <div className={cn(
        "fixed z-[9999] transition-all duration-300 ease-in-out",
        dockPosition === 'bottom-left' ? "bottom-3 left-3" : 
        dockPosition === 'bottom-right' ? "bottom-3 right-3" : 
        "bottom-3 left-1/2 -translate-x-1/2" // default bottom-center
      )}>
        <TooltipProvider>
          <Dock 
            direction="middle" 
            iconSize={35} 
            iconMagnification={50} 
            className="rounded-2xl bg-black/20 shadow-xl backdrop-blur-lg p-4"
            style={{ border: '1px solid rgba(255, 255, 255, 0.1)' }}
          >
            <DockIcon onClick={handleGetHint}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="p-3.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer">
                    <Lightbulb className="w-5 h-5 text-amber-500" />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Get Hint {question?.hints?.length > 0 && `(${question.hints.length} available)`}</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>


            <DockIcon onClick={handleShowTopics}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="p-3.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer">
                    <List className="w-5 h-5 text-purple-500" />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Topic Questions</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>
            

            
            <DockIcon onClick={() => toggleChat(true)}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="p-3.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer">
                    <MessageSquare className="w-5 h-5 text-emerald-500" />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>AI Chat</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>

            <DockIcon onClick={handleShowQuestion}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="p-3.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer">
                    <Code className="w-5 h-5 text-blue-500" />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Analyze Code</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>

            <DockIcon onClick={handleCloudIndicatorClick}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="p-3.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer">
                      {syncIndicator.icon}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{syncIndicator.label}</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>

            <DockIcon onClick={() => toggleSettingsModal(true)}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="p-3.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer">
                      <Settings className="w-5 h-5 text-gray-400" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Settings</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
          </Dock>
        </TooltipProvider>
      </div>

      {showNotSavedNotice && (
        <div
          className={cn(
            "fixed bottom-20 z-[10000] px-4 py-2 rounded-xl border border-white/10 bg-black/70 text-xs text-white/70 backdrop-blur",
            getNoticePositionClass()
          )}
        >
          Kindly submit the code. If it&#39;s correct, it will be saved to the cloud.
        </div>
      )}

      {/* Hint Modal */}
      {showHint && question && (
        <div 
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-2xl bg-black/20 backdrop-blur-2xl shadow-2xl rounded-3xl p-6 text-white z-[10000]"
          style={{ border: '1px solid rgba(255, 255, 255, 0.1)' }}
        >
          <button 
            onClick={() => toggleHint(false)}
            className="absolute top-4 right-4 p-1 hover:bg-white/10 rounded-full transition-colors opacity-70 hover:opacity-100"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="space-y-4">
            <div className="flex flex-col space-y-1.5">
              <h2 className="text-xl font-semibold tracking-tight">
                💡 Hint {currentHintIndex + 1} of {question.hints.length}
              </h2>
              <p className="text-sm text-white/70">
                {question.title} - {question.difficulty}
              </p>
            </div>
            
            <div className="py-4 bg-white/5 rounded-xl p-4">
              <p className="leading-relaxed">
                {question.hints[currentHintIndex]}
              </p>
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                onClick={handlePrevHint}
                disabled={currentHintIndex === 0}
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                ← Previous
              </button>
              
              <span className="text-sm text-white/70">
                Topics: {question.topicTags.map(t => t.name).join(', ')}
              </span>
              
              <button
                onClick={handleNextHint}
                disabled={currentHintIndex === question.hints.length - 1}
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cloud Solution Modal */}
      <AnimatePresence>
      {showCloudSolutionModal && question && (
        <CloudSolutionModal
          setShowCloudSolution={toggleCloudSolutionModal}
          questionData={question}
          solutions={cloudSolutions?.[question.questionId]}
          showSavePrompt={hasUnsavedLocalChanges}
        />
      )}
      </AnimatePresence>

      
      {/* Question Details Modal */}
      <AnimatePresence>
      {showQuestionModal && question && (
        <QuestionModal 
          setShowQuestion={toggleQuestionModal}
          questionData={question}
          getDifficultyColor={getDifficultyColor}
          getStats={getStats}
          getSimilarQuestions={getSimilarQuestions}
        />
      )}
      </AnimatePresence>
      
      {/* Topic List Modal */}
      <AnimatePresence>
      {showTopicModal && (
        <TopicModal 
          setShowTopic={toggleTopicModal}
        />
      )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
      {showSettingsModal && (
        <SettingsModal 
          setShowSettings={toggleSettingsModal}
        />
      )}
      </AnimatePresence>


    </>
  )
}
