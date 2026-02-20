import { useState } from 'react';
import { LayoutDashboard, Settings, TrendingUp, FileText, Pin, BarChart3, Building } from 'lucide-react';

interface SidebarProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  onExpandedChange?: (expanded: boolean) => void;
}

export const Sidebar = ({ activeTab = 'Overview', onTabChange, onExpandedChange }: SidebarProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  const handleMouseEnter = () => {
    if (!isPinned) {
      setIsExpanded(true);
      onExpandedChange?.(true);
    }
  };

  const handleMouseLeave = () => {
    if (!isPinned) {
      setIsExpanded(false);
      onExpandedChange?.(false);
    }
  };

  const handlePinClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newPinnedState = !isPinned;
    setIsPinned(newPinnedState);
    
    if (newPinnedState) {
      // Si se fija, asegurar que esté expandido
      setIsExpanded(true);
      onExpandedChange?.(true);
    } else {
      // Si se desfija, colapsar
      setIsExpanded(false);
      onExpandedChange?.(false);
    }
  };

  const tabs = [
    { name: 'Overview', icon: LayoutDashboard, disabled: false },
    { name: 'Dashboard', icon: BarChart3, disabled: false },
    { name: 'Control Panel', icon: Settings, disabled: true },
    { name: 'Progress', icon: TrendingUp, disabled: true },
    { name: 'Reports', icon: FileText, disabled: false },
  ];

  return (
    <aside
      className={`fixed left-0 top-0 h-full bg-slate-900 border-r border-slate-800 flex flex-col z-30 transition-all duration-300 ease-in-out ${
        isExpanded ? 'w-64' : 'w-20'
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Logo y título */}
      <div className={`flex items-center gap-3 border-b border-slate-800 transition-all duration-300 h-16 ${
        isExpanded ? 'px-6' : 'px-4 justify-center'
      }`}>
        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-black/20">
          <div className="w-6 h-6 bg-slate-900 rounded-lg flex items-center justify-center rotate-12">
            <span className="text-white text-xs font-black -rotate-12"><Building className="w-4 h-4 text-[#00A19A]" /></span>
          </div>
        </div>
        {isExpanded && (
          <div className="flex items-center gap-2 flex-1 animate-in fade-in duration-200">
            <span className="text-white font-black text-xl tracking-tighter">Muxonity</span>
            
            <button
              onClick={handlePinClick}
              className={`ml-auto p-1.5 rounded-md transition-colors ${
                isPinned 
                  ? 'bg-slate-800 text-white' 
                  : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'
              }`}
              title={isPinned ? 'Desfijar sidebar' : 'Fijar sidebar'}
            >
              <Pin className={`w-4 h-4 ${isPinned ? 'fill-current' : ''} transition-all duration-200`} />
            </button>
          </div>
        )}
      </div>

      {/* Items de navegación */}
      <nav className={`flex-1 py-6 space-y-1.5 transition-all duration-300 ${
        isExpanded ? 'px-3' : 'px-2'
      }`}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.name;
          const isDisabled = tab.disabled ?? false;
          
          return (
            <button
              key={tab.name}
              disabled={isDisabled}
              onClick={() => !isDisabled && onTabChange?.(tab.name)}
              className={`w-full flex items-center gap-3 rounded-xl transition-all duration-200 text-left ${
                isExpanded ? 'px-4 py-3' : 'px-3 py-3 justify-center'
              } ${
                isDisabled
                  ? 'opacity-20 cursor-not-allowed filter grayscale'
                  : isActive
                    ? 'bg-slate-700 text-white shadow-lg shadow-slate-800/20 translate-x-1'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
              }`}
              title={!isExpanded ? tab.name : undefined}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              {isExpanded && (
                <span className={`text-sm font-bold tracking-tight animate-in fade-in duration-200`}>
                  {tab.name}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}