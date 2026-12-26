import React, { useState } from 'react';
import { Film, Menu, Upload, X } from 'lucide-react';

interface StudioNavbarProps {
  activeSection: 'studio' | 'library' | 'script';
  onNavigate: (section: 'studio' | 'library' | 'script') => void;
  onTriggerUpload: () => void;
}

export const StudioNavbar: React.FC<StudioNavbarProps> = ({
  activeSection,
  onNavigate,
  onTriggerUpload,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: 'studio' | 'library' | 'script'; label: string }> = [
    { id: 'studio', label: 'Studio' },
    { id: 'library', label: 'Sample Library' },
    { id: 'script', label: 'Subtitle Editor' },
  ];

  const handleNavClick = (id: 'studio' | 'library' | 'script') => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0F19]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('studio')}
          className="flex shrink-0 items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] rounded-lg"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#00E5FF]/15 text-[#00E5FF] ring-1 ring-[#00E5FF]/35">
            <Film className="h-5 w-5" />
          </span>
          <span className="font-display whitespace-nowrap text-lg font-bold tracking-tight text-white">
            ToonVerse <span className="text-[#FFD700]">Hindi</span>
          </span>
        </button>

        {/* Zone 2: Concise Nav Links (Desktop) */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-1"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#00E5FF] bg-[#00E5FF]/10'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onTriggerUpload}
            className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-[#00E5FF] px-3.5 py-2 text-sm font-semibold text-[#0B0F19] transition-colors hover:bg-[#33ECFF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700]"
          >
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">Upload Video</span>
            <span className="sm:hidden">Upload</span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-200 hover:bg-white/[0.06] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile"
          className="border-t border-white/[0.08] bg-[#0F1422] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#00E5FF]/12 text-[#00E5FF]'
                      : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
};
