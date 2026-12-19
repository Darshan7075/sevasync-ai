'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '../lib/api';
import Link from 'next/link';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function SearchPage() {
  const searchParams = useSearchParams();
  const rawQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(rawQuery);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchSearch = async (q) => {
    if (!q) return setResults([]);
    setLoading(true);
    try {
      const data = await api.search(q);
      setResults(data);
    } catch(e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { fetchSearch(rawQuery); }, [rawQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    history.pushState(null, '', `/search?q=${encodeURIComponent(query)}`);
    fetchSearch(query);
  };

  return (
    <div className="space-y-6 pt-4 max-w-5xl mx-auto pb-12">
      <div className="animate-fadeIn">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3 mb-6">
          <M icon="search" className="text-blue-500 text-4xl" /> Global Search
        </h1>
        
        <form onSubmit={handleSearch} className="mb-8 relative shadow-xl shadow-blue-500/5 rounded-2xl">
          <M icon="search" className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl text-slate-400" />
          <input 
            value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search by City, Area, Problem Type, or NGO Name..."
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl pl-16 pr-6 py-5 text-lg shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 font-medium"
            autoFocus
          />
          <button type="submit" className="absolute right-4 top-1/2 -translate-y-1/2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md shadow-blue-500/20">
            Search
          </button>
        </form>
      </div>

      <div className="animate-fadeInUp stagger-1">
        {loading ? (
          <div className="space-y-4">
             <div className="h-24 w-full skeleton rounded-2xl" />
             <div className="h-24 w-full skeleton rounded-2xl" />
          </div>
        ) : results.length > 0 ? (
          <div className="grid gap-4">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
              <span className="w-6 h-px bg-slate-300 dark:bg-slate-700"></span> {results.length} Matches Found
            </h2>
            {results.map(r => (
              <div key={r.id} className="glass-card p-5 rounded-2xl hover:border-blue-400 dark:hover:border-blue-500 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md ${r.urgency === 'High' ? 'bg-red-50 text-red-600' : r.urgency === 'Medium' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                      {r.urgency} Urgency
                    </span>
                    <span className="text-xs font-bold text-slate-500">{r.ngo_name} · Case {r.case_id || `#${r.id}`}</span>
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg">{r.issue_type} in {r.area}, {r.city}</h3>
                  <p className="text-sm text-slate-500 line-clamp-1 mt-1">{r.description}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`px-3 py-1 text-xs font-bold rounded-full ${r.status === 'Open' ? 'bg-red-50 text-red-600 border border-red-200' : r.status === 'Assigned' ? 'bg-blue-50 text-blue-600 border border-blue-200' : 'bg-slate-100 text-slate-500'}`}>
                    {r.status}
                  </span>
                  <Link href="/reports" className="text-blue-500 hover:text-blue-600 font-bold text-sm bg-blue-50 dark:bg-blue-500/10 px-4 py-2 rounded-xl">View Cases</Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          query && !loading && (
            <div className="text-center py-20 bg-white/50 dark:bg-slate-900/50 rounded-3xl border border-slate-100 dark:border-slate-800">
              <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4 text-4xl"><M icon="search_off" /></div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">No matching cases found</h3>
              <p className="text-slate-500">Try adjusting your search criteria (City, Area, Problem Type, or NGO Name).</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
