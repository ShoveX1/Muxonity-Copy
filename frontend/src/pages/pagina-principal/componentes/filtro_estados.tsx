import { Funnel } from 'lucide-react';

export type StatusFilter = 'All' | 'Peripherals' | 'Wi-Fi' | 'Cameras' | 'Cabled';

interface StatusFiltersProps {
  activeFilters: StatusFilter[];
  onToggle: (filter: StatusFilter) => void;
}

const filters: StatusFilter[] = ['All', 'Peripherals', 'Wi-Fi', 'Cameras', 'Cabled'];
const disabledFilters: StatusFilter[] = ['Peripherals'];

const filterColors: Record<StatusFilter, string> = {
  'All': 'bg-slate-900 border-slate-700',
  'Peripherals': 'bg-slate-400 border-slate-400',
  'Wi-Fi': 'bg-[#4498e6]/90 border-[#4498e6]/90',
  'Cameras': 'bg-[#7f4fd7]/90 border-[#7f4fd7]/90',
  'Cabled': 'bg-[#00A19A]/90 border-[#00A19A]/90',
};

export const StatusFilters = ({ activeFilters, onToggle }: StatusFiltersProps) => {
  return (
    <div className="flex items-center gap-2">
      <Funnel className="w-5 h-5 text-slate-700" />
      <label className="text-sm font-medium text-slate-700"> layers:</label>
      <div className="flex items-center gap-2">
        {filters.map((filter) => {
          const isActive = activeFilters.includes(filter);
          const disabled = disabledFilters.includes(filter);
          const activeClass = filterColors[filter] || 'bg-[#00A19A] border-[#00A19A]';

          return (
            <button
              key={filter}
              disabled={disabled}
              onClick={() => {
                if (disabled) return;
                onToggle(filter);
              }}
              className={`px-4 py-1 text-sm font-medium rounded-lg border transition-all duration-200 ${
                disabled
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-50'
                  : isActive
                    ? `${activeClass} text-white shadow-md transform scale-105`
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>
    </div>
  );
};

