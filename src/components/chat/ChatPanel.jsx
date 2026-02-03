import React, { useState, useRef, useEffect } from 'react';
import { Send, X, Settings, Trash2, Key, Bot, User, Loader2, MessageSquare, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react'; // Updated import
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import useChatStore from '../../store/chatStore';
import useKeysStore from '../../store/keysStore';
import { streamChatResponse } from '../../services/ai-chat';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button'; 
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';

// Simple Message Component
const MessageItem = ({ role, content, isStreaming }) => {
  const isUser = role === 'user';
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex gap-3 mb-4",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
        <div className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border",
            isUser ? "bg-blue-500/20 border-blue-500/30 text-blue-400" : "bg-violet-500/20 border-violet-500/30 text-violet-300"
        )}>
            {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
        </div>
        
        <div className={cn(
            "max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed border",
            isUser 
                ? "bg-blue-500/10 border-blue-500/20 text-blue-100 rounded-tr-none shadow-sm" 
                : "bg-white/5 border-white/10 text-gray-300 rounded-tl-none shadow-sm"
        )}>
            {isUser ? (
                <div className="whitespace-pre-wrap">{content}</div>
            ) : (
                <ReactMarkdown 
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                    components={{
                        code({node, inline, className, children, ...props}) {
                            const match = /language-(\w+)/.exec(className || '')
                            return !inline && match ? (
                                <div className="rounded-md bg-black/50 border border-white/10 my-2 overflow-hidden">
                                    <div className="px-3 py-1 bg-white/5 border-b border-white/5 text-[10px] text-white/40 font-mono">
                                        {match[1]}
                                    </div>
                                    <code className="block p-3 overflow-x-auto text-[10px] font-mono text-violet-200/90" {...props}>
                                        {children}
                                    </code>
                                </div>
                            ) : (
                                <code className="bg-white/10 px-1 py-0.5 rounded text-white font-mono text-xs" {...props}>
                                    {children}
                                </code>
                            )
                        },
                        p: ({children}) => <p className="mb-2 last:mb-0">{children} {isStreaming && <span className="inline-block w-1.5 h-3 bg-violet-400 ml-0.5 animate-pulse align-middle" />}</p>,
                        ul: ({children}) => <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>,
                        ol: ({children}) => <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>,
                    }}
                >
                    {content}
                </ReactMarkdown>
            )}
        </div>
    </motion.div>
  );
};

export default function ChatPanel() {
    const { 
        isOpen, 
        toggleChat, 
        chatHistory, 
        currentQuestionId, 
        addMessage, 
        clearHistory,
        context,
        model
    } = useChatStore();

    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showKeyInput, setShowKeyInput] = useState(false);
    const { geminiApiKey, setGeminiApiKey } = useKeysStore();
    
    // Auto-scroll logic
    const scrollRef = useRef(null);
    
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [chatHistory, currentQuestionId, isLoading, isOpen]);

    // Current thread
    const messages = currentQuestionId ? (chatHistory[currentQuestionId] || []) : [];

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;
        if (!process.env.VITE_GEMINI_API_KEY && !geminiApiKey) {
            setShowKeyInput(true);
            return;
        }

        const userMsg = input.trim();
        setInput('');
        setError(null);
        
        // Optimistic update
        addMessage(currentQuestionId, { role: 'user', content: userMsg });
        setIsLoading(true);

        try {
            // Prepare messages for API (exclude potentially weird fields if any)
            const historyForApi = messages.map(m => ({ role: m.role, content: m.content }));
            historyForApi.push({ role: 'user', content: userMsg });

            // Stream response
            // For now, we simple-wait the response, but ideally we'd stream it into the store
            // Since we are using a custom store, we'll wait for the full text or stream chunk-by-chunk
            // The `streamChatResponse` returns a streaming result. 
            // We need to handle the stream to update the UI "live".
            
            // Note: `streamText` from 'ai' returns { textStream }
            const { textStream } = await streamChatResponse(
                geminiApiKey || import.meta.env.VITE_GEMINI_API_KEY, 
                historyForApi, 
                context,
                model
            );

            let fullResponse = "";
            let uniqueId = Date.now();
            
            // Add placeholder message
            addMessage(currentQuestionId, { role: 'assistant', content: "", id: uniqueId });
            
            for await (const delta of textStream) {
                fullResponse += delta;
                
                // Update the last message (assistant's) with new content
                // We need a way to update the LAST message in the store for this question
                // Since our store `addMessage` appends, we might need an `updateLastMessage` action
                // For MVP, let's just cheat and update direct state or use a specialized setter
                useChatStore.setState(state => {
                    const hist = state.chatHistory[currentQuestionId] || [];
                    const last = hist[hist.length - 1];
                    if (last && last.role === 'assistant') { // Check ID if possible
                         const newHist = [...hist];
                         newHist[newHist.length - 1] = { ...last, content: fullResponse };
                         return { 
                             chatHistory: { 
                                 ...state.chatHistory, 
                                 [currentQuestionId]: newHist 
                             } 
                         };
                    }
                    return {};
                });
            }

        } catch (err) {
            console.error(err);
            setError(err.message || "Failed to generate response");
        } finally {
            setIsLoading(false);
        }
    };
    
    // Key Handling
    const [tempKey, setTempKey] = useState(geminiApiKey || '');

    useEffect(() => {
        setTempKey(geminiApiKey || '');
    }, [geminiApiKey]);
    const saveKey = () => {
        setGeminiApiKey(tempKey);
        setShowKeyInput(false);
    };

    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            className={cn(
                "fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[9999] overflow-hidden flex flex-col font-sans",
                "w-[900px] h-[650px]",
                "bg-black/40 backdrop-blur-3xl shadow-2xl rounded-[2rem] border border-white/10"
            )}
            style={{ border: '1px solid rgba(255, 255, 255, 0.1)' }}
        >
             {/* Header */}
             <div className="p-6 pb-4 border-b border-white/5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-violet-500/20 rounded-xl border border-violet-500/20 shadow-[0_0_15px_rgba(139,92,246,0.15)]">
                        <MessageSquare className="w-5 h-5 text-violet-300" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white tracking-tight font-outfit">Brute Force</h2>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className={cn("w-1.5 h-1.5 rounded-full", context ? "bg-violet-400 animate-pulse shadow-[0_0_8px_#8b5cf6]" : "bg-white/20")}></span>
                            <span className="text-xs text-white/40 font-medium">
                                {context ? 'Context Active' : 'No Context'}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button 
                        onClick={() => setShowKeyInput(!showKeyInput)}
                        className="p-2 hover:bg-white/10 rounded-full text-white/40 hover:text-white transition-colors"
                        title="API Settings"
                    >
                        <Settings className="w-4 h-4" />
                    </button>
                    <button 
                        onClick={() => toggleChat(false)}
                        className="p-2 hover:bg-white/10 rounded-full text-white/40 hover:text-white transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
             </div>
             
             {/* API Key Wall */}
             {(showKeyInput || (!geminiApiKey && !process.env.VITE_GEMINI_API_KEY)) ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-6">
                    <div className="p-4 bg-violet-500/10 rounded-full border border-violet-500/20 shadow-[0_0_20px_rgba(139,92,246,0.2)]">
                        <Key className="w-8 h-8 text-violet-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-white mb-2 font-outfit">Configure API Key</h3>
                        <p className="text-xs text-white/50 mb-6 leading-relaxed">
                            To use the AI coding assistant, please provide your Google Gemini API Key. 
                            It is stored locally on your device.
                        </p>
                        <div className="space-y-3">
                            <Input 
                                value={tempKey}
                                onChange={(e) => setTempKey(e.target.value)}
                                type="password"
                                placeholder="sk-..."
                                className="bg-black/40 border-white/10 text-white placeholder:text-white/20 h-10 rounded-xl"
                            />
                            <Button onClick={saveKey} className="w-full bg-violet-600 hover:bg-violet-500 text-white font-medium h-10 rounded-xl shadow-lg shadow-violet-600/20 transition-all">
                                Save Key & Continue
                            </Button>
                            <p className="text-[10px] text-white/30">
                                Don't have one? <a href="https://aistudio.google.com/app/apikey" target="_blank" className="text-emerald-400 hover:underline">Get it here</a>
                            </p>
                        </div>
                    </div>
                </div>
             ) : (
                <>
                    {/* Chat Area */}
                    <div className="flex-1 overflow-y-auto p-4 custom-scrollbar" ref={scrollRef}>
                        {messages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center opacity-50 p-6">
                                <Bot className="w-12 h-12 text-emerald-500/50 mb-4" />
                                <p className="text-white font-medium mb-1">How can I help you?</p>
                                <p className="text-xs text-white/50">
                                    I have context about "{context?.title || 'the current problem'}" and your code.
                                </p>
                            </div>
                        ) : (
                            messages.map((m, i) => (
                                <MessageItem 
                                    key={i} 
                                    role={m.role} 
                                    content={m.content} 
                                    isStreaming={isLoading && i === messages.length - 1 && m.role === 'assistant'}
                                />
                            ))
                        )}
                        {isLoading && messages[messages.length-1]?.role === 'user' && (
                             <motion.div 
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                className="flex gap-3"
                             >
                                <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                                    <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                                </div>
                                <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-sm text-gray-400 flex items-center gap-2">
                                     Thinking...
                                </div>
                             </motion.div>
                        )}
                        {error && (
                            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-xs my-4">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                {error}
                            </div>
                        )}
                    </div>

                    {/* Input Area */}
                    <div className="p-6 pt-2">
                        <div className="relative group">
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 rounded-2xl opacity-0 group-hover:opacity-100 transition duration-500 blur"></div>
                            <div className="relative">
                            <textarea
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if(e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSend();
                                    }
                                }}
                                placeholder="Ask a question..."
                                className="w-full bg-black/40 border border-white/10 hover:border-violet-500/30 focus:border-violet-500/50 rounded-xl pl-4 pr-12 py-4 text-xs text-white placeholder:text-white/20 resize-none outline-none focus:ring-0 transition-all custom-scrollbar shadow-inner"
                                rows={1}
                                style={{ minHeight: '44px', maxHeight: '120px' }}
                            />
                            <button 
                                onClick={handleSend}
                                disabled={!input.trim() || isLoading}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-violet-600 hover:bg-violet-500 rounded-xl text-white shadow-lg shadow-violet-600/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                    <div className="mt-2 flex justify-between items-center px-1">
                             <span className="text-[10px] text-white/20">Press Enter to send, Shift+Enter for newline</span>
                             {messages.length > 0 && (
                                 <button 
                                    onClick={() => clearHistory(currentQuestionId)}
                                    className="text-[10px] text-red-400/50 hover:text-red-400 flex items-center gap-1 transition-colors"
                                 >
                                    <Trash2 className="w-3 h-3" />
                                    Clear Chat
                                 </button>
                             )}
                        </div>
                    </div>
                </>
             )}
        </motion.div>
    );
}
