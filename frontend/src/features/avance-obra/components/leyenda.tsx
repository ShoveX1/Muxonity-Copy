export const Leyenda = () => {
  return (
    <div className="inline-flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-white/90 backdrop-blur border border-slate-200 px-4 py-2 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-slate-300"></div>
        <span className="text-sm text-slate-700">Available</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-orange-500"></div>
        <span className="text-sm text-slate-700">Incomplete</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-[#00A19A]/70"></div>
        <span className="text-sm text-slate-700">Completed (process)</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-[#00A19A]"></div>
        <span className="text-sm text-slate-700">Completed (ready)</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-rose-400"></div>
        <span className="text-sm text-slate-700">Blocked</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
        <span className="text-sm text-slate-700">Rework</span>
      </div>
    </div>
  );
};
  
  