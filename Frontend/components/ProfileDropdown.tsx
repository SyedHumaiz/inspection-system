'use client';

import { useState, useRef, useEffect } from 'react';

interface ProfileDropdownProps {
  user: {
    name?: string;
    email?: string;
  } | null;
  onLogout: () => void;
  themeColor?: string; // 'indigo' or 'sky'
}

export function ProfileDropdown({ user, onLogout, themeColor = 'indigo' }: ProfileDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const bgColor = themeColor === 'indigo' ? 'bg-indigo-50' : 'bg-sky-50';
  const borderColor = themeColor === 'indigo' ? 'border-indigo-100' : 'border-sky-100';
  const textColor = themeColor === 'indigo' ? 'text-indigo-600' : 'text-sky-600';
  const hoverBg = themeColor === 'indigo' ? 'hover:bg-indigo-100' : 'hover:bg-sky-100';

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Avatar */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`h-10 w-10 rounded-full ${bgColor} border-2 ${borderColor} flex items-center justify-center ${textColor} font-black shadow-sm transition-transform active:scale-95`}
      >
        {user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-64 bg-white rounded-2xl shadow-2xl border border-gray-100 py-4 z-[100] animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="px-6 pb-4 border-b border-gray-50">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Authenticated as</p>
            <p className="text-sm font-black text-gray-900 break-all">{user?.email}</p>
          </div>
          
          <div className="px-2 pt-2">
            <button
              onClick={() => {
                setIsOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-3 px-4 py-3 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors group"
            >
              <div className="p-2 bg-rose-50 group-hover:bg-rose-100 rounded-lg transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </div>
              <span className="font-black uppercase tracking-widest text-[10px]">Sign Out System</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
