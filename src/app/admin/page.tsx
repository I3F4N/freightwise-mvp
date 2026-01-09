'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import * as XLSX from 'xlsx'; // The Excel Library
import { Trash2, Plus, RefreshCw, LayoutDashboard, Sparkles, UploadCloud, Loader2, FileSpreadsheet } from 'lucide-react';

export default function Admin() {
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false); // State for Bulk
  const [rates, setRates] = useState<any[]>([]);
  const [carriers, setCarriers] = useState<any[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    carrier_id: '',
    origin_port: '',
    dest_port: '',
    container_type: '20GP',
    base_price: '',
    transit_time: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const { data: carrierData } = await supabase.from('carriers').select('*');
    if (carrierData) setCarriers(carrierData);

    const { data: rateData } = await supabase
      .from('freight_rates')
      .select('*, carriers(name)')
      .order('created_at', { ascending: false });
    if (rateData) setRates(rateData);
  }

  // --- 1. AI PDF PARSER (The "Wow" Demo) ---
  async function handleAiUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.files || e.target.files.length === 0) return;
    
    setAiLoading(true);
    const file = e.target.files[0];
    const uploadData = new FormData();
    uploadData.append("file", file);

    try {
      const response = await fetch('/api/parse-rate', {
        method: 'POST',
        body: uploadData,
      });
      const data = await response.json();
      
      if (data.error) throw new Error(data.error);

      // Carrier Matching Logic
      let matchedCarrierId = '';
      if (data.carrier) {
        const found = carriers.find(c => 
          c.name.toLowerCase().includes(data.carrier.toLowerCase()) || 
          data.carrier.toLowerCase().includes(c.name.toLowerCase())
        );
        if (found) matchedCarrierId = found.id;
      }

      setFormData(prev => ({
        ...prev,
        origin_port: data.origin || prev.origin_port,
        dest_port: data.dest || prev.dest_port,
        base_price: data.price ? String(data.price) : prev.base_price,
        transit_time: data.transit ? String(data.transit) : prev.transit_time,
        carrier_id: matchedCarrierId || prev.carrier_id
      }));

      alert("AI Analysis Complete. Please review the form.");

    } catch (err) {
      console.error(err);
      alert("AI Error. Using fallback mode.");
    } finally {
      setAiLoading(false);
      e.target.value = ''; 
    }
  }

  // --- 2. BULK EXCEL UPLOADER (FIXED) ---
  async function handleBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.files || e.target.files.length === 0) return;
    setBulkLoading(true);

    const file = e.target.files[0];
    const reader = new FileReader();

    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        
        // FIX 1: Force "data" to be a list of any objects
        const data = XLSX.utils.sheet_to_json(ws) as any[]; 

        if (data.length === 0) throw new Error("Sheet is empty");

        const rowsToInsert: any[] = [];
        let skipped = 0;

        // FIX 2: Removed ": any" from the loop variable
        for (const row of data) {
          // 1. Find Carrier ID by Name
          // Excel Header must be "Carrier"
          const carrierName = row['Carrier'] || row['carrier'];
          
          if (!carrierName) {
            skipped++;
            continue; 
          }

          const matchedCarrier = carriers.find(c => 
            c.name.toLowerCase().trim() === carrierName.toString().toLowerCase().trim()
          );

          if (!matchedCarrier) {
            skipped++;
            continue; // Skip if carrier doesn't exist in DB
          }

          rowsToInsert.push({
            carrier_id: matchedCarrier.id,
            origin_port: (row['Origin'] || row['POL']).toUpperCase(),
            dest_port: (row['Destination'] || row['POD']).toUpperCase(),
            container_type: row['Type'] || '20GP',
            base_price: Number(row['Price']),
            transit_time: Number(row['Transit']),
            valid_from: new Date().toISOString(),
            valid_to: '2025-12-31',
            surcharges: [{ code: 'BAF', amount: 100 }] // Default surcharge
          });
        }

        if (rowsToInsert.length > 0) {
          const { error } = await supabase.from('freight_rates').insert(rowsToInsert);
          if (error) throw error;
          alert(`SUCCESS: Uploaded ${rowsToInsert.length} rates. (${skipped} skipped due to unknown carrier)`);
          fetchData();
        } else {
          alert(`No valid rows found. Check that your Excel "Carrier" column matches: ${carriers.map(c => c.name).join(', ')}`);
        }

      } catch (err: any) {
        alert("Upload Failed: " + err.message);
      } finally {
        setBulkLoading(false);
        e.target.value = '';
      }
    };
    reader.readAsBinaryString(file);
  }

  // --- 3. MANUAL SUBMIT ---
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.from('freight_rates').insert({
      carrier_id: formData.carrier_id,
      origin_port: formData.origin_port.toUpperCase(),
      dest_port: formData.dest_port.toUpperCase(),
      container_type: formData.container_type,
      base_price: Number(formData.base_price),
      transit_time: Number(formData.transit_time),
      valid_from: new Date().toISOString(),
      valid_to: '2025-12-31',
      surcharges: [{ code: 'BAF', amount: 150 }] 
    });

    if (!error) {
      fetchData();
      setFormData({ ...formData, base_price: '', transit_time: '' });
    } else {
      alert('Error: ' + error.message);
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this rate?')) return;
    const { error } = await supabase.from('freight_rates').delete().eq('id', id);
    if (!error) fetchData();
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-8">
      <div className="max-w-6xl mx-auto">
        
        <div className="flex justify-between items-center mb-8 border-b border-slate-800 pb-4">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <LayoutDashboard className="text-emerald-500" />
            FreightWise <span className="text-slate-500">Admin</span>
          </h1>
          <button onClick={() => fetchData()} className="text-sm text-slate-400 hover:text-white flex items-center gap-1">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>

        {/* --- UPLOAD ZONE GRID --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          
          {/* 1. AI PDF PARSER */}
          <label className="flex flex-col items-center justify-center w-full p-6 border-2 border-dashed border-slate-700 rounded-xl hover:border-purple-500 hover:bg-slate-900/50 transition-all cursor-pointer group">
            <input type="file" className="hidden" accept="image/*,.pdf" onChange={handleAiUpload} disabled={aiLoading || bulkLoading} />
            <div className="flex flex-col items-center gap-2 text-slate-400 group-hover:text-purple-400">
              {aiLoading ? <Loader2 className="h-8 w-8 animate-spin" /> : <Sparkles className="h-8 w-8" />}
              <span className="font-mono font-bold text-sm">AI DOC PARSER</span>
              <span className="text-xs text-slate-600">PDF / Images (Single)</span>
            </div>
          </label>

          {/* 2. BULK EXCEL UPLOADER */}
          <label className="flex flex-col items-center justify-center w-full p-6 border-2 border-dashed border-slate-700 rounded-xl hover:border-emerald-500 hover:bg-slate-900/50 transition-all cursor-pointer group">
            <input type="file" className="hidden" accept=".xlsx,.csv" onChange={handleBulkUpload} disabled={aiLoading || bulkLoading} />
            <div className="flex flex-col items-center gap-2 text-slate-400 group-hover:text-emerald-400">
              {bulkLoading ? <Loader2 className="h-8 w-8 animate-spin" /> : <FileSpreadsheet className="h-8 w-8" />}
              <span className="font-mono font-bold text-sm">BULK EXCEL INGEST</span>
              <span className="text-xs text-slate-600">.XLSX (1000+ Rows)</span>
            </div>
          </label>
        </div>

        {/* --- MANUAL ENTRY --- */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-12 shadow-lg">
          <h2 className="text-sm font-bold text-slate-400 uppercase mb-4 tracking-wider">Manual Override</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-7 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs font-mono text-slate-500 mb-1">CARRIER</label>
              <select 
                className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded"
                value={formData.carrier_id}
                onChange={e => setFormData({...formData, carrier_id: e.target.value})}
                required
              >
                <option value="">Select Carrier...</option>
                {carriers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <input className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded uppercase" placeholder="POL" value={formData.origin_port} onChange={e => setFormData({...formData, origin_port: e.target.value})} required />
            </div>
            <div>
              <input className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded uppercase" placeholder="POD" value={formData.dest_port} onChange={e => setFormData({...formData, dest_port: e.target.value})} required />
            </div>
            <div>
              <select className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded" value={formData.container_type} onChange={e => setFormData({...formData, container_type: e.target.value})}>
                <option value="20GP">20GP</option>
                <option value="40GP">40GP</option>
                <option value="40HC">40HC</option>
              </select>
            </div>
             <div>
              <input type="number" className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded" placeholder="Days" value={formData.transit_time} onChange={e => setFormData({...formData, transit_time: e.target.value})} required />
            </div>
            <div>
              <input type="number" className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded" placeholder="$$$" value={formData.base_price} onChange={e => setFormData({...formData, base_price: e.target.value})} required />
            </div>
            <div className="md:col-span-7 lg:col-span-1">
              <button type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold p-3 rounded flex justify-center items-center gap-2">
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          </form>
        </div>

        {/* --- TABLE --- */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 bg-slate-950/50">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Live Market Data</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950 text-slate-500 font-mono text-xs uppercase">
                <tr>
                  <th className="p-4">Carrier</th>
                  <th className="p-4">Route</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Transit</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rates.map((rate) => (
                  <tr key={rate.id} className="hover:bg-slate-800/50 transition">
                    <td className="p-4 font-bold text-white">{rate.carriers?.name}</td>
                    <td className="p-4 font-mono">{rate.origin_port} → {rate.dest_port}</td>
                    <td className="p-4"><span className="bg-slate-800 px-2 py-1 rounded text-xs">{rate.container_type}</span></td>
                    <td className="p-4 text-emerald-400 font-bold">${rate.base_price}</td>
                    <td className="p-4">{rate.transit_time} Days</td>
                    <td className="p-4 text-right">
                      <button onClick={() => handleDelete(rate.id)} className="text-red-500 hover:text-red-400 p-2 rounded transition"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}