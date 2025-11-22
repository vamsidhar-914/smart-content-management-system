"use client";

import { type ReactNode, useEffect } from "react";
import { Header } from "./Header";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  // Add fade-in animation effect
  useEffect(() => {
    // Apply any client-side effects needed for the layout
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 animate-fade-in">
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-blue-900/20 to-transparent blur-2xl opacity-20"></div>
      <Header />
      <main className="py-10 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-purple-900/20 to-transparent blur-2xl opacity-20"></div>
    </div>
  );
}