import React, { useState } from 'react';
import { motion, AnimatePresence } from "motion/react";
import { X, Settings, Key, LayoutPanelLeft, Monitor, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import useStore from '../../store/useStore';
import useChatStore from '../../store/chatStore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function SettingsModal({ setShowSettings }) {
    const { 
        ui: { dockPosition },
        setDockPosition
    } = useStore();

    const { 
        apiKey, 
        setApiKey,
        model,
        setModel
    } = useChatStore();

    const [tempKey, setTempKey] = useState(apiKey || '');
    const [activeTab, setActiveTab] = useState('general');

    const handleSaveKey = () => {
        setApiKey(tempKey);
    };

    const models = [
        { id: 'gemini-3-flash-preview', name: 'Gemini 3.0 Flash Preview' },
        { id: 'gemini-3-pro-preview', name: 'Gemini 3.0 Pro Preview' },
        { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
        { id: 'gemini-flash-latest', name: 'Gemini Flash Latest' },
        { id: 'gemini-flash-lite-latest', name: 'Gemini Flash Lite Latest' },
    ];

    const positionOptions = [
        { id: 'bottom-left', label: 'Bottom Left', class: 'items-start justify-start' },
        { id: 'bottom-center', label: 'Bottom Center', class: 'items-center justify-center' },
        { id: 'bottom-right', label: 'Bottom Right', class: 'items-end justify-end' },
    ];

    return (
        <AnimatePresence>
            <motion.div 
                layout
                initial={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
                animate={{ 
                    opacity: 1, 
                    scale: 1, 
                    filter: "blur(0px)" 
                }}
                exit={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
                transition={{ type: "spring", damping: 25, stiffness: 300, layout: { duration: 0.3 } }}
                className={cn(
                    "fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[10000] overflow-hidden flex flex-col font-sans",
                    "w-[900px] h-[650px]",
                    "bg-black/40 backdrop-blur-3xl shadow-2xl rounded-[2rem] border border-white/20"
                )}
                style={{ border: '1px solid rgba(255, 255, 255, 0.1)' }}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-6 pb-2 shrink-0 border-b border-white/5">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-gray-500/20 rounded-xl border border-gray-500/20">
                            <Settings className="w-5 h-5 text-gray-300" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white tracking-tight font-outfit">Settings</h2>
                            <p className="text-xs text-white/40">Configure extension preferences</p>
                        </div>
                    </div>
                    <button 
                        onClick={() => setShowSettings(false)}
                        className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <Tabs 
                    defaultValue="general" 
                    value={activeTab} 
                    onValueChange={setActiveTab}
                    className="flex-1 flex flex-row min-h-0"
                >
                    {/* Sidebar */}
                    <div className="w-64 border-r border-white/5 bg-white/5 p-4 space-y-2">
                        <TabsList className="bg-transparent border-0 p-0 h-auto flex-col gap-1 w-full items-stretch">
                            <TabsTrigger 
                                value="general" 
                                className="justify-start px-4 py-3 rounded-xl data-[state=active]:bg-white/10 data-[state=active]:text-white text-white/50 hover:text-white hover:bg-white/5 transition-all font-medium gap-3 border-0"
                            >
                                <Key className="w-4 h-4" />
                                General (API Key)
                            </TabsTrigger>
                            <TabsTrigger 
                                value="appearance" 
                                className="justify-start px-4 py-3 rounded-xl data-[state=active]:bg-white/10 data-[state=active]:text-white text-white/50 hover:text-white hover:bg-white/5 transition-all font-medium gap-3 border-0"
                            >
                                <Monitor className="w-4 h-4" />
                                Appearance
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    {/* Content */}
                    <div className="flex-1 bg-black/20 overflow-y-auto custom-scrollbar p-8">
                        
                        <TabsContent value="general" className="mt-0 space-y-8 outline-none animate-in fade-in slide-in-from-right-4 duration-300">
                            <div className="space-y-6 max-w-2xl">
                                <div>
                                    <h3 className="text-lg font-semibold text-white mb-1">API Configuration</h3>
                                    <p className="text-sm text-white/50">Manage your connection to Google Gemini.</p>
                                </div>

                                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
                                    <div className="flex items-center gap-4 mb-2">
                                        <div className="p-3 bg-violet-500/20 rounded-xl border border-violet-500/20">
                                            <Key className="w-6 h-6 text-violet-300" />
                                        </div>
                                        <div>
                                            <h4 className="text-base font-medium text-white">Gemini API Key</h4>
                                            <p className="text-xs text-white/40">Required for AI Chat functionality</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3 pt-2">
                                        <label className="text-xs text-white/50 uppercase tracking-wider block">Your API Key</label>
                                        <div className="flex gap-2">
                                            <Input 
                                                value={tempKey}
                                                onChange={(e) => setTempKey(e.target.value)}
                                                type="password"
                                                placeholder="sk-..."
                                                className="bg-black/40 border-white/10 text-white placeholder:text-white/20 h-11 rounded-xl flex-1"
                                            />
                                            <Button 
                                                onClick={handleSaveKey} 
                                                className="bg-violet-600 hover:bg-violet-500 text-white font-medium h-11 px-6 rounded-xl shadow-lg shadow-violet-600/20 transition-all"
                                            >
                                                Save
                                            </Button>
                                        </div>
                                        {apiKey && (
                                            <div className="flex items-center gap-2 text-green-400 text-xs bg-green-500/10 px-3 py-1.5 rounded-lg border border-green-500/20 w-fit">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                Key successfully saved
                                            </div>
                                        )}
                                        <p className="text-[10px] text-white/30 pt-1">
                                            Don't have one? <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">Get it here</a>. Stored locally via Chrome Storage.
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
                                    <div className="flex items-center gap-4 mb-2">
                                        <div className="p-3 bg-blue-500/20 rounded-xl border border-blue-500/20">
                                            <Monitor className="w-6 h-6 text-blue-300" />
                                        </div>
                                        <div>
                                            <h4 className="text-base font-medium text-white">AI Model</h4>
                                            <p className="text-xs text-white/40">Select the model to use for Chat and Analysis</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3 pt-2">
                                        <label className="text-xs text-white/50 uppercase tracking-wider block">Selected Model</label>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            {models.map((m) => (
                                                <button
                                                    key={m.id}
                                                    onClick={() => setModel(m.id)}
                                                    className={cn(
                                                        "p-3 rounded-xl border text-sm font-medium transition-all text-left flex items-center justify-between",
                                                        model === m.id 
                                                            ? "bg-blue-500/20 border-blue-500/50 text-white shadow-[0_0_15px_rgba(59,130,246,0.15)]" 
                                                            : "bg-black/40 border-white/10 text-white/70 hover:bg-white/5 hover:text-white"
                                                    )}
                                                >
                                                    {m.name}
                                                    {model === m.id && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="appearance" className="mt-0 space-y-8 outline-none animate-in fade-in slide-in-from-right-4 duration-300">
                             <div className="space-y-6 max-w-2xl">
                                <div>
                                    <h3 className="text-lg font-semibold text-white mb-1">Dock Settings</h3>
                                    <p className="text-sm text-white/50">Customize the positioning of your tool dock.</p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {positionOptions.map((opt) => (
                                        <button
                                            key={opt.id}
                                            onClick={() => setDockPosition(opt.id)}
                                            className={cn(
                                                "relative group p-4 rounded-2xl border transition-all duration-300 text-left space-y-3 hover:-translate-y-1",
                                                dockPosition === opt.id 
                                                    ? "bg-violet-500/20 border-violet-500/50 shadow-[0_0_20px_rgba(139,92,246,0.15)] ring-1 ring-violet-500/40" 
                                                    : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                                            )}
                                        >
                                            <div className="bg-black/40 rounded-lg h-24 w-full border border-white/5 relative overflow-hidden">
                                                 {/* Mock Screen */}
                                                 <div className={cn(
                                                     "absolute bottom-2 flex gap-1 p-1 bg-white/10 rounded-full border border-white/10 backdrop-blur-sm transform scale-75 origin-bottom",
                                                     opt.id === 'bottom-left' ? 'left-2' : 
                                                     opt.id === 'bottom-center' ? 'left-1/2 -translate-x-1/2' : 
                                                     'right-2'
                                                 )}>
                                                     <div className="w-2 h-2 rounded-full bg-white/40"></div>
                                                     <div className="w-2 h-2 rounded-full bg-white/40"></div>
                                                     <div className="w-2 h-2 rounded-full bg-white/40"></div>
                                                 </div>
                                            </div>
                                            <div>
                                                <div className="flex items-center justify-between">
                                                    <h4 className={cn("text-sm font-medium", dockPosition === opt.id ? "text-white" : "text-white/70")}>{opt.label}</h4>
                                                    {dockPosition === opt.id && <CheckCircle2 className="w-4 h-4 text-violet-400" />}
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                             </div>
                        </TabsContent>

                    </div>
                </Tabs>
            </motion.div>
        </AnimatePresence>
    );
}
