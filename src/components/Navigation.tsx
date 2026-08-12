import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Search, PlusCircle, History } from 'lucide-react';
import { cn } from '../lib/utils';

export function Navigation() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md border-t border-white/10 pb-safe">
      <div className="flex items-center justify-around h-16 max-w-md mx-auto px-4 relative">
        <NavItem to="/" icon={<Home className="w-6 h-6" />} label="Home" />
        <NavItem to="/search" icon={<Search className="w-6 h-6" />} label="Search" />
        
        {/* Upload FAB */}
        <div className="relative -top-5">
          <NavLink
            to="/upload"
            className={({ isActive }) => cn(
              "flex items-center justify-center w-14 h-14 rounded-full shadow-lg transition-transform active:scale-95",
              isActive ? "bg-emerald-400 text-black shadow-emerald-500/50" : "bg-emerald-500 text-black shadow-emerald-500/20"
            )}
          >
            <PlusCircle className="w-8 h-8" />
          </NavLink>
        </div>

        <NavItem to="/history" icon={<History className="w-6 h-6" />} label="History" />
      </div>
    </nav>
  );
}

function NavItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => cn(
        "flex flex-col items-center justify-center w-16 h-full gap-1 transition-colors",
        isActive ? "text-emerald-400" : "text-zinc-500 hover:text-zinc-300"
      )}
    >
      {icon}
      <span className="text-[10px] font-medium">{label}</span>
    </NavLink>
  );
}
