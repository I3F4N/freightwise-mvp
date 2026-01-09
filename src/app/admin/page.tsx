'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Trash2, Plus, RefreshCw, LayoutDashboard } from 'lucide-react';

export default function Admin() {
  const [loading, setLoading] = useState(false);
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

  // 1. Initial Data Fetch (Carriers for dropdown, Rates for table)
  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    // Get Carriers
    const { data: carrierData } = await supabase.from('carriers').select('*');
    if (carrierData) setCarriers(carrierData);

    // Get Rates
    const { data: rateData } = await supabase
      .from('freight_rates')
      .select('*, carriers(name)')
      .order('created_at', { ascending: false });
    if (rateData) setRates(rateData);
  }

  // 2. Add New Rate
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    // Default Surcharges (Automated for MVP efficiency)
    const defaultSurcharges = [
      { code: 'BAF', amount: 150 },
      { code: 'THC', amount: 250 },
      { code: 'DOC', amount: 50 }
    ];

    const { error } = await supabase.from('freight_rates').insert({
      carrier_id: formData.carrier_id,
      origin_port: formData.origin_port.toUpperCase(),
      dest_port: formData.dest_port.toUpperCase(),
      container_type: formData.container_type,
      base_price: Number(formData.base_price),
      transit_time: Number(formData.transit_time),
      valid_from: new Date().toISOString(), // Today
      valid_to: '2025-12-31', // End of year default
      surcharges: defaultSurcharges 
    });

    if (!error) {
      alert('Rate Injected Successfully');
      fetchData(); // Refresh table
      // Reset critical form fields only
      setFormData({ ...formData, base_price: '', transit_time: '' });
    } else {
      alert('Error: ' + error.message);
    }
    setLoading(false);
  }

  // 3. Delete Rate
  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this rate?')) return;
    
    const { error } = await supabase.from('freight_rates').delete().eq('id', id);
    if (!error) fetchData();
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-8">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-8 border-b border-slate-800 pb-4">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <LayoutDashboard className="text-emerald-500" />
            FreightWise <span className="text-slate-500">Admin</span>
          </h1>
          <button onClick={() => fetchData()} className="text-sm text-slate-400 hover:text-white flex items-center gap-1">
            <RefreshCw className="h-4 w-4" /> Refresh Data
          </button>
        </div>

        {/* SECTION 1: INJECT RATE */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-12 shadow-lg">
          <h2 className="text-sm font-bold text-slate-400 uppercase mb-4 tracking-wider">Inject New Market Rate</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-7 gap-4 items-end">
            
            {/* Carrier Dropdown */}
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

            {/* Ports */}
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1">POL</label>
              <input 
                className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded uppercase"
                placeholder="AEDXB"
                value={formData.origin_port}
                onChange={e => setFormData({...formData, origin_port: e.target.value})}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1">POD</label>
              <input 
                className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded uppercase"
                placeholder="INMAA"
                value={formData.dest_port}
                onChange={e => setFormData({...formData, dest_port: e.target.value})}
                required
              />
            </div>

            {/* --- NEW FIELDS (TYPE & TRANSIT) --- */}
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1">TYPE</label>
              <select 
                className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded"
                value={formData.container_type}
                onChange={e => setFormData({...formData, container_type: e.target.value})}
              >
                <option value="20GP">20GP</option>
                <option value="40GP">40GP</option>
                <option value="40HC">40HC</option>
              </select>
            </div>

             <div>
              <label className="block text-xs font-mono text-slate-500 mb-1">DAYS</label>
              <input 
                type="number"
                className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded"
                placeholder="12"
                value={formData.transit_time}
                onChange={e => setFormData({...formData, transit_time: e.target.value})}
                required
              />
            </div>
            {/* ---------------------------------- */}

            {/* Price */}
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1">PRICE</label>
              <input 
                type="number"
                className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded"
                placeholder="450"
                value={formData.base_price}
                onChange={e => setFormData({...formData, base_price: e.target.value})}
                required
              />
            </div>
            
            {/* Submit */}
            <div className="md:col-span-7 lg:col-span-1">
              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold p-3 rounded flex justify-center items-center gap-2"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          </form>
        </div>

        {/* SECTION 2: LIVE RATES TABLE */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 bg-slate-950/50">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Active Database Records</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950 text-slate-500 font-mono text-xs uppercase">
                <tr>
                  <th className="p-4">Carrier</th>
                  <th className="p-4">Route</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Base Cost</th>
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
                      <button 
                        onClick={() => handleDelete(rate.id)}
                        className="text-red-500 hover:text-red-400 p-2 hover:bg-red-950 rounded transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {rates.length === 0 && (
              <div className="p-8 text-center text-slate-500 font-mono">DATABASE EMPTY</div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}