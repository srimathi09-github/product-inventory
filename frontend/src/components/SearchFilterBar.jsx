import React from 'react';

export default function SearchFilterBar({ q, setQ, category, setCategory, onImport, onExport, categories }) {
  return (
    <div className="bar">
      <input placeholder="Search products..." value={q} onChange={e=>setQ(e.target.value)} />
      <select value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="">All Categories</option>
        {categories.map(c => <option key={c} value={c}>{c}</option>)}
      </select>

      <div style={{marginLeft:'auto'}}>
        <button onClick={onImport}>Import</button>
        <button onClick={onExport} className="secondary" style={{marginLeft:8}}>Export</button>
      </div>
    </div>
  );
}
