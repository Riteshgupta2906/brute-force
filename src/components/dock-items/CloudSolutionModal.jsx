import { X, Cloud, Code2, Clock, Copy, CloudUpload } from 'lucide-react';
import { motion, AnimatePresence } from "motion/react";
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';

export default function CloudSolutionModal({ setShowCloudSolution, questionData, solutions, showSavePrompt = false }) {
    const [selectedLang, setSelectedLang] = useState(null);
    const [selectedVersion, setSelectedVersion] = useState(null);
    const [copied, setCopied] = useState(false);

    const languages = solutions ? Object.keys(solutions) : [];
    const versions = selectedLang && solutions?.[selectedLang] ? solutions[selectedLang] : [];

    useEffect(() => {
        if (!languages.length) {
            setSelectedLang(null);
            return;
        }

        if (!selectedLang || !solutions[selectedLang]) {
            setSelectedLang(languages[0]);
        }
    }, [languages, selectedLang, solutions]);

    useEffect(() => {
        if (!versions.length) {
            setSelectedVersion(null);
            return;
        }

        if (!selectedVersion || !versions.find(item => item.version === selectedVersion)) {
            setSelectedVersion(versions[0].version);
        }
    }, [versions, selectedVersion]);

    const formatSubmittedAt = (value) => {
        if (!value) return '';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleString();
    };

    const selectedEntry = versions.find(item => item.version === selectedVersion) || versions[0];

    const handleCopy = async () => {
        if (!selectedEntry?.code) return;
        try {
            await navigator.clipboard.writeText(selectedEntry.code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            setCopied(false);
        }
    };

    const handleSubmit = () => {
        const submitButton = document.querySelector('[data-e2e-locator="console-submit-button"]');
        if (submitButton) {
            submitButton.click();
            return;
        }
        alert('Submit button not found. Please submit directly in LeetCode.');
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: 80, scale: 0.95, filter: "blur(10px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 80, scale: 0.95, filter: "blur(10px)" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className={cn(
                    "fixed bottom-24 left-1/2 -translate-x-1/2 z-[10000] overflow-hidden flex flex-col",
                    "bg-black/40 backdrop-blur-3xl shadow-2xl rounded-[2rem] border border-white/20",
                    "w-[820px] h-[520px]"
                )}
                style={{ border: '1px solid rgba(255, 255, 255, 0.1)' }}
            >
                <div className="p-6 pb-4 flex justify-between items-start shrink-0 border-b border-white/5">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-emerald-500/20 rounded-xl border border-emerald-500/20">
                            <Cloud className="w-5 h-5 text-emerald-300" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white tracking-tight font-outfit">Cloud Solution Found</h2>
                            <p className="text-xs text-white/40">
                                {questionData?.title || 'Solution'} · {questionData?.difficulty || 'Unknown'}
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={() => setShowCloudSolution(false)}
                        className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {showSavePrompt && (
                    <div className="mx-6 mt-4 mb-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <CloudUpload className="w-4 h-4 text-amber-300" />
                            <span>Your local code differs from the cloud. Submit to save the latest solution.</span>
                        </div>
                        <button
                            onClick={handleSubmit}
                            className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border border-amber-500/30 transition-colors"
                        >
                            Submit to Save
                        </button>
                    </div>
                )}

                <div className="flex items-center justify-between p-4 border-b border-white/5 bg-white/5">
                    <div className="flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-white/60" />
                        <div className="flex gap-1 overflow-x-auto no-scrollbar max-w-[320px]">
                            {languages.map(lang => (
                                <button
                                    key={lang}
                                    onClick={() => setSelectedLang(lang)}
                                    className={cn(
                                        "px-3 py-1 rounded-full text-xs font-medium transition-all border whitespace-nowrap",
                                        selectedLang === lang 
                                            ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/30' 
                                            : 'bg-transparent text-white/40 hover:text-white/60 border-transparent'
                                    )}
                                >
                                    {lang}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {versions.length > 0 && (
                            <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-white/40" />
                                <select
                                    value={selectedVersion || ''}
                                    onChange={(e) => setSelectedVersion(e.target.value)}
                                    className="bg-black/40 border border-white/10 text-white text-xs rounded-md px-2 py-1 focus:outline-none"
                                >
                                    {versions.map((item) => (
                                        <option key={item.version} value={item.version}>
                                            {item.version}{item.submitted_at ? ` - ${formatSubmittedAt(item.submitted_at)}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <button
                            onClick={handleCopy}
                            disabled={!selectedEntry?.code}
                            className="flex items-center gap-1 text-xs text-white/70 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            <Copy className="w-4 h-4" />
                            {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-hidden relative">
                    {selectedEntry?.code ? (
                        <pre className="w-full h-full p-6 text-sm font-mono overflow-auto text-gray-300 leading-relaxed scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                            {selectedEntry.code}
                        </pre>
                    ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-white/30">
                            <Cloud className="w-12 h-12 opacity-20 mb-4" />
                            <p className="text-sm">No cloud solution available.</p>
                        </div>
                    )}
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
