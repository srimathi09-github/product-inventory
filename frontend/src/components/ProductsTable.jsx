import React, { useEffect, useState } from 'react';
import api from '../api';
import SearchFilterBar from './SearchFilterBar';
import HistorySidebar from './HistorySidebar';
import { toast } from 'react-toastify';

export default function ProductsTable(){
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingData, setEditingData] = useState({});
  const [selectedProduct, setSelectedProduct] = useState(null);

  const fetchAll = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch products');
    }
  };

  useEffect(()=>{ fetchAll(); }, []);

  // search (simple)
  useEffect(()=>{
    let canceled = false;
    const doSearch = async () => {
      try {
        if (!q) return fetchAll();
        const res = await api.get(`/products/search?name=${encodeURIComponent(q)}`);
        if (!canceled) setProducts(res.data);
      } catch (err) {
        console.error(err);
      }
    }
    doSearch();
    return ()=>{ canceled = true; }
  }, [q]);

  const filtered = products.filter(p => category ? p.category === category : true);
  const categories = Array.from(new Set(products.map(p=>p.category).filter(Boolean)));

  const startEdit = (p) => { setEditingId(p.id); setEditingData({...p}); }
  const cancelEdit = ()=>{ setEditingId(null); setEditingData({}); }
  const saveEdit = async (id) => {
    try {
      const updated = {...editingData};
      // optimistic update
      setProducts(prev => prev.map(r => r.id===id ? updated : r));
      const res = await api.put(`/products/${id}`, updated);
      setProducts(prev => prev.map(r => r.id===id ? res.data : r));
      setEditingId(null);
      toast.success('Saved');
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Save failed');
      fetchAll();
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete product?')) return;
    try {
      await api.delete(`/products/${id}`);
      setProducts(prev => prev.filter(p => p.id !== id));
      toast.success('Deleted');
    } catch (err) {
      toast.error('Delete failed');
    }
  };

  const handleImport = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('file', file);
      try {
        const res = await api.post('/products/import', fd, { headers: {'Content-Type':'multipart/form-data'} });
        toast.success(`Added ${res.data.added}, skipped ${res.data.skipped}`);
        if (res.data.duplicates?.length) {
          console.log('duplicates', res.data.duplicates);
        }
        fetchAll();
      } catch (err) {
        toast.error(err?.response?.data?.error || 'Import failed');
      }
    };
    input.click();
  };

  const handleExport = async () => {
    try {
      const res = await api.get('/products/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'products_export.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Export failed');
    }
  };

  return (
    <div className="container" onClick={()=>setSelectedProduct(null)}>
      <SearchFilterBar q={q} setQ={setQ} category={category} setCategory={setCategory} onImport={handleImport} onExport={handleExport} categories={categories} />
      <table className="products">
        <thead>
          <tr><th>Image</th><th>Name</th><th>Unit</th><th>Category</th><th>Brand</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {filtered.map(p => (
            <tr key={p.id} onClick={()=>setSelectedProduct(p)}>
              <td><img src={p.image || 'https://via.placeholder.com/60'} alt="" style={{width:60}}/></td>
              <td>{editingId===p.id ? <input value={editingData.name} onChange={e=>setEditingData({...editingData, name:e.target.value})}/> : p.name}</td>
              <td>{editingId===p.id ? <input value={editingData.unit} onChange={e=>setEditingData({...editingData, unit:e.target.value})}/> : p.unit}</td>
              <td>{editingId===p.id ? <input value={editingData.category} onChange={e=>setEditingData({...editingData, category:e.target.value})}/> : p.category}</td>
              <td>{editingId===p.id ? <input value={editingData.brand} onChange={e=>setEditingData({...editingData, brand:e.target.value})}/> : p.brand}</td>
              <td>{editingId===p.id ? <input type="number" value={editingData.stock} onChange={e=>setEditingData({...editingData, stock:Number(e.target.value)})}/> : p.stock}</td>
              <td>
                <span className={p.stock>0 ? 'label in' : 'label out'}>{p.stock>0 ? 'In Stock' : 'Out of Stock'}</span>
              </td>
              <td>
                {editingId===p.id ? (
                  <>
                    <button onClick={(e)=>{ e.stopPropagation(); saveEdit(p.id); }}>Save</button>
                    <button onClick={(e)=>{ e.stopPropagation(); cancelEdit(); }} className="secondary">Cancel</button>
                  </>
                ) : (
                  <>
                    <button onClick={(e)=>{ e.stopPropagation(); startEdit(p); }}>Edit</button>
                    <button onClick={(e)=>{ e.stopPropagation(); handleDelete(p.id); }} className="secondary">Delete</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {selectedProduct && (
        <HistorySidebar product={selectedProduct} onClose={()=>setSelectedProduct(null)} />
      )}
    </div>
  );
}
