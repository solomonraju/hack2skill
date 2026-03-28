/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  AlertCircle, 
  Phone, 
  Clock, 
  Stethoscope, 
  Zap, 
  Camera, 
  Send, 
  Loader2,
  ChevronRight,
  ShieldAlert,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { triageInjury, TriageResult, generateInstructionImage } from './services/gemini';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [input, setInput] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TriageResult | null>(null);
  const [instructionImages, setInstructionImages] = useState<Record<number, string>>({});
  const [generatingImages, setGeneratingImages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !image) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setInstructionImages({});
    try {
      const triageResult = await triageInjury(input, image || undefined);
      setResult(triageResult);
      
      // Start generating images for the instructions
      setGeneratingImages(true);
      const imagePromises = triageResult.actions.slice(0, 3).map(async (action, index) => {
        const imgUrl = await generateInstructionImage(action);
        if (imgUrl) {
          setInstructionImages(prev => ({ ...prev, [index]: imgUrl }));
        }
      });
      await Promise.all(imagePromises);
      setGeneratingImages(false);
    } catch (err) {
      console.error(err);
      setError("Failed to analyze. Please try again or call emergency services if urgent.");
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'High': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'Medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'Low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'Critical': return <ShieldAlert className="w-6 h-6" />;
      case 'High': return <AlertCircle className="w-6 h-6" />;
      case 'Medium': return <Info className="w-6 h-6" />;
      case 'Low': return <Stethoscope className="w-6 h-6" />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-red-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-red-600 p-1.5 rounded-lg">
              <Zap className="w-5 h-5 text-white fill-white" />
            </div>
            <h1 className="font-bold text-xl tracking-tight">FirstAid AI</h1>
          </div>
          <div className="flex items-center gap-4">
            <a 
              href="tel:911" 
              className="flex items-center gap-2 bg-red-50 text-red-600 px-3 py-1.5 rounded-full text-sm font-semibold hover:bg-red-100 transition-colors"
            >
              <Phone className="w-4 h-4" />
              Call 911
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="space-y-8">
          {/* Input Section */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              What is the emergency?
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Describe the symptoms or injury (e.g., 'deep cut on leg, bleeding heavily, person feels faint')"
                  className="w-full min-h-[120px] p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all resize-none text-lg"
                />
                <div className="absolute bottom-3 right-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={cn(
                      "p-2 rounded-lg border border-gray-200 hover:bg-white transition-colors",
                      image ? "bg-red-50 border-red-200 text-red-600" : "bg-gray-50 text-gray-500"
                    )}
                    title="Upload photo of injury"
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageUpload} 
                    accept="image/*" 
                    className="hidden" 
                  />
                </div>
              </div>

              {image && (
                <div className="relative inline-block">
                  <img src={image} alt="Injury preview" className="h-24 w-24 object-cover rounded-lg border border-gray-200" />
                  <button 
                    type="button"
                    onClick={() => setImage(null)}
                    className="absolute -top-2 -right-2 bg-white border border-gray-200 rounded-full p-1 shadow-sm hover:bg-gray-50"
                  >
                    <AlertCircle className="w-3 h-3 rotate-45" />
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || (!input.trim() && !image)}
                className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white font-bold py-4 rounded-xl shadow-lg shadow-red-200 transition-all flex items-center justify-center gap-2 text-lg group"
              >
                {loading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <>
                    Get Immediate Help
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>
          </section>

          {/* Results Section */}
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <p className="font-medium">{error}</p>
              </motion.div>
            )}

            {result && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Severity Card */}
                <div className={cn(
                  "p-6 rounded-2xl border-2 flex items-center justify-between",
                  getSeverityColor(result.severity)
                )}>
                  <div className="flex items-center gap-4">
                    {getSeverityIcon(result.severity)}
                    <div>
                      <p className="text-sm font-bold uppercase tracking-wider opacity-70">Severity Level</p>
                      <h3 className="text-2xl font-black">{result.severity}</h3>
                    </div>
                  </div>
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-bold uppercase tracking-wider opacity-70">Time Window</p>
                    <p className="text-xl font-bold">{result.timeWindow}</p>
                  </div>
                </div>

                {/* Emergency Call Card */}
                <div className={cn(
                  "p-6 rounded-2xl border flex items-start gap-4",
                  result.callEmergency.required 
                    ? "bg-red-600 text-white border-red-700 shadow-xl shadow-red-100" 
                    : "bg-white border-gray-200"
                )}>
                  <Phone className={cn("w-8 h-8 flex-shrink-0", result.callEmergency.required ? "text-white" : "text-red-500")} />
                  <div>
                    <h4 className="text-xl font-bold mb-1">
                      Call Emergency Services? {result.callEmergency.required ? "YES" : "NO"}
                    </h4>
                    <p className={cn("text-lg", result.callEmergency.required ? "text-red-50" : "text-gray-600")}>
                      {result.callEmergency.reason}
                    </p>
                    {result.callEmergency.required && (
                      <a 
                        href="tel:911" 
                        className="inline-block mt-4 bg-white text-red-600 px-6 py-2 rounded-full font-black hover:bg-gray-100 transition-colors"
                      >
                        DIAL 911 NOW
                      </a>
                    )}
                  </div>
                </div>

                {/* Actions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                    <h4 className="text-lg font-bold mb-4 flex items-center justify-between text-red-600">
                      <div className="flex items-center gap-2">
                        <Zap className="w-5 h-5 fill-red-600" />
                        Immediate Actions
                      </div>
                      {generatingImages && (
                        <div className="flex items-center gap-2 text-xs font-medium text-gray-400 animate-pulse">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Generating Visuals...
                        </div>
                      )}
                    </h4>
                    <ul className="space-y-6">
                      {result.actions.map((action, i) => (
                        <li key={i} className="space-y-3">
                          <div className="flex gap-3">
                            <span className="flex-shrink-0 w-6 h-6 bg-red-100 text-red-600 rounded-full flex items-center justify-center font-bold text-sm">
                              {i + 1}
                            </span>
                            <p className="text-gray-700 leading-tight font-medium">{action}</p>
                          </div>
                          {instructionImages[i] && (
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="relative aspect-video rounded-xl overflow-hidden border border-gray-200 shadow-sm"
                            >
                              <img 
                                src={instructionImages[i]} 
                                alt={`Visual guide for step ${i + 1}`} 
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute bottom-2 right-2 bg-black/50 backdrop-blur-sm text-white text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wider">
                                4K Hyper-realistic Guide
                              </div>
                            </motion.div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                      <h4 className="text-lg font-bold mb-2 flex items-center gap-2">
                        <Stethoscope className="w-5 h-5 text-blue-500" />
                        Possible Condition
                      </h4>
                      <p className="text-xl font-semibold text-gray-800">{result.condition}</p>
                      <p className="mt-2 text-gray-600 leading-relaxed">{result.explanation}</p>
                    </div>

                    <div className="bg-gray-100 rounded-2xl p-6 border border-gray-200">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        Priority Window
                      </h4>
                      <p className="text-lg font-bold text-gray-700">{result.timeWindow}</p>
                    </div>
                  </div>
                </div>

                {/* Disclaimer */}
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-gray-500 leading-tight">
                    <strong>DISCLAIMER:</strong> This is an AI-generated triage tool and NOT a substitute for professional medical advice, diagnosis, or treatment. If you are in a life-threatening situation, call emergency services immediately.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Empty State / Tips */}
          {!result && !loading && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { icon: <Zap className="text-orange-500" />, title: "Be Specific", desc: "Mention bleeding, breathing, or consciousness." },
                { icon: <Camera className="text-blue-500" />, title: "Add Photo", desc: "A clear photo helps the AI identify the injury type." },
                { icon: <Phone className="text-red-500" />, title: "Call 911", desc: "If in doubt, always call emergency services first." }
              ].map((tip, i) => (
                <div key={i} className="bg-white p-4 rounded-xl border border-gray-100 flex flex-col items-center text-center">
                  <div className="mb-2">{tip.icon}</div>
                  <h5 className="font-bold text-sm">{tip.title}</h5>
                  <p className="text-xs text-gray-500">{tip.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <footer className="max-w-3xl mx-auto px-4 py-12 text-center text-gray-400 text-sm">
        <p>© 2026 FirstAid AI Triage Assistant</p>
      </footer>
    </div>
  );
}
