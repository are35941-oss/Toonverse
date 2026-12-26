import React, { useState } from 'react';
import { Menu, Play, Search, User, X } from 'lucide-react';
import { NavSection } from '../types/toon';

interface NavbarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  watchlistCount: number;
  onOpenProfile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'indian', label: 'Indian Cartoons' },
  { id: 'anime-international', label: 'Anime & International' },
  { id: 'movies', label: 'Movies' },
  { id: 'watchlist', label: 'Watchlist' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  onSelectSection,
  searchQuery,
  onSearchChange,
  watchlistCount,
  onOpenProfile,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const handleNavClick = (id: NavSection) => {
    onSelectSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0B0F19]/92 backdrop-blur-md border-b border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] rounded-lg py-1"
        >
          <span className="w-8 h-8 rounded-lg bg-[#FF4D4D] flex items-center justify-center text-white shadow-sm">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </span>
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white">
            ToonVerse <span className="text-[#00E5FF]">Hindi</span>
          </span>
        </button>

        {/* Zone 2: Primary Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] rounded ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                {item.id === 'watchlist' && watchlistCount > 0 && (
                  <span className="ml-1.5 font-mono-nums text-xs text-[#00E5FF]">
                    ({watchlistCount})
                  </span>
                )}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#FF4D4D] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Live Search & Profile Action */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="hidden md:flex items-center relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search shows, anime, Hindi dub..."
              aria-label="Search titles, categories, or dub type"
              className="w-56 xl:w-72 pl-9 pr-8 py-2 text-sm bg-[#131926] text-slate-100 placeholder:text-slate-400 border border-white/10 rounded-lg focus:outline-none focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 text-slate-400 hover:text-white p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Toggle search"
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-lg bg-[#131926] border border-white/10 text-slate-200 hover:text-white"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Open profile and audio preferences"
            className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#131926] border border-white/10 text-slate-200 hover:text-white hover:border-[#00E5FF]/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF]"
          >
            <User className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg bg-[#131926] border border-white/10 text-slate-200 hover:text-white"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden px-4 pb-3 pt-1 border-t border-white/5 bg-[#0B0F19]">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search titles, categories, Official or AI Hindi..."
              className="w-full pl-9 pr-8 py-2.5 text-sm bg-[#131926] text-slate-100 placeholder:text-slate-400 border border-white/10 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden px-4 py-3 border-t border-white/10 bg-[#0F1524] flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${
                  isActive
                    ? 'bg-[#FF4D4D]/15 text-white font-semibold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'watchlist' && watchlistCount > 0 && (
                  <span className="font-mono-nums text-xs text-[#00E5FF]">
                    {watchlistCount} saved
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
};
