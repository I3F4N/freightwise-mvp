'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { processRates, RateResult } from '@/lib/logic';
import { 
  Search, 
  Ship, 
  ArrowRight, 
  BrainCircuit, 
  Clock, 
  Calendar,
  Weight,
  Container,
  AlertCircle 
} from 'lucide-react';

export default function Home() {
  // --- CORE STATE ---
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RateResult[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Search Parameters
  const [pol, setPol] = useState(''); 
  const [pod, setPod] = useState(''); 
  const [containerType, setContainerType] = useState('20GP'); // Default to Standard
  const [weight, setWeight] = useState('');
  const [readyDate, setReadyDate] = useState('');

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setResults([]);

    try {
      // 1. BUILD QUERY
      // We filter by Route AND Container Type now.
      const { data, error } = await supabase
        .from('freight_rates')
        .select('*, carriers(name)')
        .eq('origin_port', pol.toUpperCase().trim())
        .eq('dest_port', pod.toUpperCase().trim())
        .eq('container_type', containerType); // <--- NEW FILTER

      if (error) throw error;

      if (!data || data.length === 0) {
        setErrorMsg(`NO RATES FOUND FOR ${pol} -> ${pod} (${containerType}). TRY 'AEDXB' -> 'INMAA'.`);
      } else {
        // 2. PROCESS LOGIC
        const smartResults = processRates(data);
        setResults(smartResults);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('SYSTEM ERROR: DATA FETCH FAILED.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-emerald-500/30">
      
      {/* HEADER */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse"></div>
            <h1 className="text-lg font-bold tracking-tight text-white">
              FREIGHT<span className="text-slate-500">WISE</span> <span className="text-xs bg-slate-800 px-2 py-0.5 rounded text-slate-400">MVP</span>
            </h1>
          </div>
          <div className="flex gap-4 text-xs font-mono text-slate-500">
            <span>USB: CONNECTED</span>
            <span>DB: ONLINE</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        
        {/* COMMAND CONSOLE */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-slate-400 mb-4 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 bg-slate-600 rounded-sm"></span>
            Mission Parameters
          </h2>
          
          <form onSubmit={handleSearch} className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl shadow-black/50">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              
              {/* --- ROW 1: ROUTING (Takes up full width on mobile, 5 cols each on desktop) --- */}
              
              {/* POL INPUT */}
              <div className="md:col-span-5 relative group">
                <label className="block text-[10px] font-mono text-slate-500 mb-1 tracking-wider">ORIGIN (POL)</label>
                <Ship className="absolute left-3 top-8 h-4 w-4 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                <input 
                  value={pol}
                  onChange={(e) => setPol(e.target.value)}
                  placeholder="AEDXB" 
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono text-sm pl-10 pr-4 py-3 rounded hover:border-slate-700 focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-700 uppercase"
                  required
                />
              </div>

              {/* ARROW ICON */}
              <div className="md:col-span-2 flex justify-center pb-3 text-slate-700">
                <ArrowRight className="h-5 w-5" />
              </div>

              {/* POD INPUT */}
              <div className="md:col-span-5 relative group">
                <label className="block text-[10px] font-mono text-slate-500 mb-1 tracking-wider">DESTINATION (POD)</label>
                <Ship className="absolute left-3 top-8 h-4 w-4 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                <input 
                  value={pod}
                  onChange={(e) => setPod(e.target.value)}
                  placeholder="INMAA" 
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono text-sm pl-10 pr-4 py-3 rounded hover:border-slate-700 focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-700 uppercase"
                  required
                />
              </div>

              {/* --- ROW 2: LOGISTICS DETAILS --- */}

              {/* CONTAINER TYPE */}
              <div className="md:col-span-4 relative group">
                <label className="block text-[10px] font-mono text-slate-500 mb-1 tracking-wider">EQUIPMENT TYPE</label>
                <Container className="absolute left-3 top-8 h-4 w-4 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                <select 
                  value={containerType}
                  onChange={(e) => setContainerType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono text-sm pl-10 pr-4 py-3 rounded appearance-none hover:border-slate-700 focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500 outline-none transition-all"
                >
                  <option value="20GP">20' Standard (20GP)</option>
                  <option value="40GP">40' Standard (40GP)</option>
                  <option value="40HC">40' High Cube (40HC)</option>
                </select>
              </div>

              {/* WEIGHT (Visual Only) */}
              <div className="md:col-span-3 relative group">
                <label className="block text-[10px] font-mono text-slate-500 mb-1 tracking-wider">CARGO WT (KG)</label>
                <Weight className="absolute left-3 top-8 h-4 w-4 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                <input 
                  type="number"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="18500" 
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono text-sm pl-10 pr-4 py-3 rounded hover:border-slate-700 focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-700"
                />
              </div>

              {/* READY DATE (Visual Only) */}
              <div className="md:col-span-3 relative group">
                <label className="block text-[10px] font-mono text-slate-500 mb-1 tracking-wider">READY TO LOAD</label>
                <Calendar className="absolute left-3 top-8 h-4 w-4 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                <input 
                  type="date"
                  value={readyDate}
                  onChange={(e) => setReadyDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono text-sm pl-10 pr-4 py-3 rounded hover:border-slate-700 focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500 outline-none transition-all [color-scheme:dark]"
                />
              </div>

              {/* EXECUTE BUTTON */}
              <div className="md:col-span-2">
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 rounded transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(16,185,129,0.2)] h-[46px]"
                >
                  {loading ? (
                    <span className="animate-pulse text-xs">SCANNING...</span>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      <span className="text-xs tracking-widest">SEARCH</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          </form>
        </section>

        {/* ERROR DISPLAY */}
        {errorMsg && (
          <div className="bg-red-950/30 border border-red-900/50 text-red-400 p-4 rounded-lg mb-8 flex items-center gap-3 font-mono text-sm">
            <AlertCircle className="h-5 w-5" />
            {errorMsg}
          </div>
        )}

        {/* RESULTS GRID */}
        <div className="space-y-4">
          {results.map((r, index) => (
            <div 
              key={r.id} 
              className="group bg-slate-900 border border-slate-800 rounded-lg p-1 overflow-hidden hover:border-slate-600 transition-all duration-300"
            >
              <div className="p-6">
                <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                  
                  {/* LEFT: CARRIER INFO */}
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-2xl font-bold text-white tracking-tight">{r.carrier}</h3>
                      {/* TAGS */}
                      <div className="flex gap-2">
                        {r.tags.map(tag => (
                          <span 
                            key={tag} 
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                              tag === 'Best Value' ? 'bg-emerald-950 text-emerald-400 border-emerald-900' : 
                              tag === 'Cheapest' ? 'bg-blue-950 text-blue-400 border-blue-900' :
                              'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 text-slate-400 text-sm font-mono mt-4">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4" />
                        {r.transitTime} DAYS
                      </div>
                      <div className="w-1 h-1 bg-slate-700 rounded-full"></div>
                      <div>BASE: ${r.basePrice.toLocaleString()}</div>
                      <div className="w-1 h-1 bg-slate-700 rounded-full"></div>
                      <div>SURCHARGES: ${r.surchargeTotal.toLocaleString()}</div>
                    </div>
                  </div>

                  {/* RIGHT: COST */}
                  <div className="text-right">
                    <div className="text-xs font-mono text-slate-500 uppercase mb-1">Total Landed Cost</div>
                    <div className="text-4xl font-bold text-emerald-400 tracking-tighter flex items-center justify-end gap-1">
                      <span className="text-2xl text-emerald-600/50">$</span>
                      {r.totalCost.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* THE "NIYAD" INSIGHT ENGINE */}
                <div className="mt-6 relative">
                  <div className="absolute -left-1 top-0 bottom-0 w-1 bg-gradient-to-b from-purple-500 to-indigo-500 rounded-full"></div>
                  <div className="bg-slate-950/50 border border-slate-800 rounded-r-lg p-4 ml-3 flex items-start gap-3">
                    <BrainCircuit className="h-5 w-5 text-purple-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-purple-400 uppercase tracking-widest block mb-1">AI Strategic Insight</span>
                      <p className="text-slate-300 text-sm leading-relaxed">
                        {r.reasoning}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* EMPTY STATE HINT */}
        {!loading && results.length === 0 && !errorMsg && (
          <div className="text-center mt-20 opacity-30">
            <Container className="h-16 w-16 mx-auto mb-4 text-slate-600" />
            <p className="font-mono text-sm text-slate-500">SYSTEM IDLE. AWAITING QUERY.</p>
          </div>
        )}

      </main>
    </div>
  );
}