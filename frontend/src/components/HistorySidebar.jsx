import React, { useEffect, useState } from 'react';
import api from '../api';

export default function HistorySidebar({ product, onClose }) {
  const [logs, setLogs] = useState([]);
  useEffect(()=>{
    (async ()=>{
      try {
        const res = await api.get(`/products/${product.id}/history`);
        setLogs(res.data);
      } catch (err) {
        console.error(err);
      }
    })();
  }, [product.id]);

  return (
    <div className="sidebar" onClick={(e)=>e.stopPropagation()}>
      <button style={{float:'right'}} onClick={onClose}>Close</button>
      <h3>History — {product.name}</h3>
      <table>
        <thead><tr><th>Date</th><th>Old</th><th>New</th><th>By</th></tr></thead>
        <tbody>
          {logs.map(l => (
            <tr key={l.id}>
              <td>{new Date(l.timestamp).toLocaleString()}</td>
              <td>{l.oldStock}</td>
              <td>{l.newStock}</td>
              <td>{l.changedBy}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
