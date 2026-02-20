import { Bell, Search, HelpCircle, Grid3x3, User, LogOut } from 'lucide-react';

import { useActivations } from '@/features/auth/hooks/useActivations';

interface HeaderProps {
  onLogout: () => void;
  onActivationsClick?: () => void;
  isStaff?: boolean;
}

export const Header = ({ onLogout, onActivationsClick, isStaff }: HeaderProps) => {
  const languages = ['US', 'EN', 'PE', 'ES'];
  const { inactiveUsers } = useActivations();

  return (
    <header className="relative h-16 border-b border-slate-800 bg-slate-900">
      <div className="h-full flex items-center justify-between px-6 gap-4">
        {/* Título y subtítulo izquierda */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0 flex flex-col justify-center leading-tight">
            <h3 className="text-lg lg:text-xl font-black text-white truncate tracking-tighter uppercase italic">
              Implementation and Monitoring System (SIM)
            </h3>
            <p className="text-[10px] lg:text-xs font-bold text-slate-400 truncate uppercase tracking-widest">
              Implementation Management & Quality Testing
            </p>
          </div>
        </div>

        {/* Barra de búsqueda centrada */}
        <div className="flex-1 max-w-2xl px-8">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-[#00A19A] transition-colors" />
            <input
              type="text"
              placeholder="Search in project..."
              className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00A19A]/30 focus:bg-slate-800 transition-all shadow-inner"
            />
          </div>
        </div>

        {/* Elementos derecha */}
        <div className="flex items-center gap-4">
          {/* Selector de idioma */}
          <div className="flex items-center gap-1 bg-slate-800/50 rounded-xl p-1 border border-slate-700/30">
            {languages.map((lang) => {
              const isEn = lang === 'EN';
              return (
                <button
                  key={lang}
                  disabled={!isEn}
                  className={`px-3 py-1.5 text-[10px] font-black rounded-lg transition-all ${
                    isEn
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 opacity-40 cursor-not-allowed'
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>

          {/* Iconos de utilidad */}
          <div className="flex items-center gap-1">
            <button className="w-9 h-9 rounded-xl hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-all">
              <HelpCircle className="w-5 h-5" />
            </button>
            
            {isStaff && (
              <button 
                onClick={onActivationsClick}
                className="w-9 h-9 rounded-xl hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white relative transition-all"
                title="Account Activations"
              >
                <Bell className="w-5 h-5" />
                {inactiveUsers.length > 0 && (
                  <span className="absolute top-2 right-2 min-w-[14px] h-3.5 px-1 bg-red-500 rounded-full border border-slate-900 text-[8px] font-black text-white flex items-center justify-center animate-pulse">
                    {inactiveUsers.length}
                  </span>
                )}
              </button>
            )}

            <button className="w-9 h-9 rounded-xl hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-all">
              <Grid3x3 className="w-5 h-5" />
            </button>
          </div>

          <div className="h-8 w-px bg-slate-800 mx-1" />

          {/* Icono de usuario */}
          <div className="relative group">
            <button className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700/50 flex items-center justify-center text-white hover:border-red-500 transition-all overflow-hidden shadow-inner cursor-pointer"
              onClick={onLogout}
              title="Logout"
            >
              <User className="w-5 h-5 text-slate-300 group-hover:hidden" />
              <LogOut className="w-5 h-5 text-red-500 hidden group-hover:block" />
            </button>
            
            {/* Tooltip Logout */}
            <div className="absolute right-0 top-full mt-2 w-32 px-3 py-2 bg-[#0F172A] border border-slate-700 rounded-xl shadow-2xl invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 z-50 pointer-events-none text-center">
              <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">Sign Out</span>
              {/* Flecha del tooltip */}
              <div className="absolute -top-1 right-4 w-2 h-2 bg-[#0F172A] border-t border-l border-slate-700 rotate-45" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
