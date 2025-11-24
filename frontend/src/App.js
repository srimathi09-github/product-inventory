import React from 'react';
import ProductsTable from './components/ProductsTable';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function App(){
  return (
    <div className="app">
      <header className="header">
        <h1>Inventory Management</h1>
      </header>
      <main>
        <ProductsTable />
      </main>
      <ToastContainer position="top-right" />
    </div>
  );
}

export default App;
