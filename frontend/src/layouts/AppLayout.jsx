import React from 'react';
import { Navbar } from '../components/Navbar.jsx';

export const AppLayout = ({ children }) => (
  <div className="flex min-h-screen flex-col bg-slate-50">
    <Navbar />
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
  </div>
);
