import {
  AlertTriangle,
  BarChart3,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  PhoneCall,
  RefreshCw,
  TrendingUp,
  Tv2,
  Wifi,
} from 'lucide-react';
import { useState, type ComponentType } from 'react';
import { useReporteCableado } from './hooks/useReporteCableado';
import type { ReporteCategoria } from './types';

const iconMap: Record<ReporteCategoria['icono'], ComponentType<{ className?: string }>> = {
  tv: Tv2,
  phone: PhoneCall,
  wifi: Wifi,
  camera: Camera,
};

const ProgressBar = ({ value, color = 'bg-[#00A19A]' }: { value: number; color?: string }) => (
  <div className="h-1.5 w-full rounded-full bg-slate-100">
    <div
      className={`h-1.5 rounded-full transition-all duration-500 ${color}`}
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);

const formatDateShort = (fechaStr: string) => {
  const date = new Date(fechaStr);
  return date.toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: '2-digit' });
};

const ReportCard = ({ categoria }: { categoria: ReporteCategoria }) => {
  const Icon = iconMap[categoria.icono];
  const numDates = categoria.columnasFechas.length;
  
  // Grid layout dinámico basado en número de fechas
  // Concepto (1.5fr) + Fechas (numDates * 0.5fr) + Progreso (1fr)
  const gridTemplate = `1.5fr repeat(${numDates}, 0.6fr) 1fr`;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden mb-6">
      {/* Header del Card (estilo imagen) */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#0F172A]">{categoria.titulo}</h2>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{categoria.id === 'wifi' ? 'COMMON AREAS' : ''}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 bg-slate-50 rounded-full px-4 py-2 border border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">GLOBAL:</span>
          <span className="text-sm font-black text-[#0F172A]">{categoria.global}%</span>
          <div className="w-20">
            <ProgressBar value={categoria.global} />
          </div>
        </div>
      </div>

      {/* Tabla estilo Excel/Reporte */}
      <div className="overflow-x-auto">
        <div className="min-w-[1000px]">
          {/* Header de la tabla */}
          <div 
            className="grid border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50/50"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            <div className="px-6 py-4">CONCEPT / METRIC</div>
            {categoria.columnasFechas.map((fecha, idx) => (
              <div 
                key={fecha} 
                className={`px-3 py-4 text-center ${idx === numDates - 1 ? 'bg-amber-50/50 text-amber-600' : ''}`}
              >
                {formatDateShort(fecha)}
              </div>
            ))}
            <div className="px-6 py-4 text-right">PROGRESS</div>
          </div>

          {/* Fila: Total End Points (Meta) */}
          <div 
            className="grid border-b border-slate-50 items-center text-xs font-bold text-slate-700 hover:bg-slate-50/30 transition-colors"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            <div className="px-6 py-5">Total End Points</div>
            {categoria.columnasFechas.map((fecha, idx) => (
              <div 
                key={fecha} 
                className={`px-3 py-5 text-center ${idx === numDates - 1 ? 'bg-amber-50/30 text-slate-900 font-black text-sm' : 'text-slate-400 font-medium'}`}
              >
                {categoria.totalPuntos}
              </div>
            ))}
            <div className="px-6 py-5 text-right text-slate-300 font-normal italic">No data</div>
          </div>

          {/* Filas de Métricas */}
          {categoria.metrics.map((metric) => (
            <div 
              key={metric.key}
              className="grid border-b border-slate-50 items-center text-xs text-slate-600 hover:bg-slate-50/30 transition-colors"
              style={{ gridTemplateColumns: gridTemplate }}
            >
              <div className="px-6 py-5 font-bold text-slate-700">{metric.label}</div>
              {categoria.columnasFechas.map((fecha, idx) => {
                const count = metric.history[fecha] || 0;
                const isLast = idx === numDates - 1;
                return (
                  <div 
                    key={fecha} 
                    className={`px-3 py-5 text-center ${isLast ? 'bg-amber-50/30 text-slate-900 font-black text-sm' : count === 0 ? 'text-slate-300' : 'text-slate-500 font-medium'}`}
                  >
                    {count === 0 && !isLast ? '--' : count}
                  </div>
                );
              })}
              <div className="px-6 py-5">
                <div className="flex flex-col items-end gap-1">
                  <span className="font-black text-[#0F172A] text-sm">{metric.porcentaje}%</span>
                  <div className="w-full">
                    <ProgressBar value={metric.porcentaje} color="bg-slate-800" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const SiteHighlight = ({ orientation }: { orientation: 'ALL' | 'WEST' | 'EAST' }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <div className="flex items-center gap-2 mb-6">
      <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
        <TrendingUp className="h-4 w-4" />
      </div>
      <h3 className="font-bold text-slate-800 uppercase text-[10px] tracking-widest">SITE HIGHLIGHT</h3>
    </div>

    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
      <div className="flex justify-between items-start mb-6">
        <div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            F-02 {orientation === 'ALL' ? 'WEST' : orientation}
          </p>
          <h4 className="text-xl font-black text-slate-800">Room V1-101</h4>
        </div>
        <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest border border-emerald-200">READY</span>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center py-3 border-b border-slate-200/50">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">CONNECTIVITY</span>
          <span className="text-xs font-black text-slate-800">CERTIFIED</span>
        </div>
        <div className="flex justify-between items-center py-3">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">HARDWARE</span>
          <span className="text-xs font-black text-emerald-600 uppercase">INSTALLED</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mt-6">
        {['CERT.', 'TERM.', 'INSP.'].map((label) => (
          <div key={label} className="bg-white rounded-xl p-3 border border-slate-200 text-center">
            <p className="text-[8px] font-bold text-slate-400 mb-2">{label}</p>
            <div className="h-5 w-5 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="h-3 w-3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const OverallStatusPanel = ({
  data,
  orientation,
}: {
  data: ReturnType<typeof useReporteCableado>['data'];
  orientation: 'ALL' | 'WEST' | 'EAST';
}) => {
  const metricIcons: Record<string, any> = {
    instalacion: TrendingUp,
    certificacion: CheckCircle2,
    terminacion: Tv2,
    inspeccion: Camera,
  };

  return (
    <div className="rounded-3xl bg-[#0F172A] text-white p-8 shadow-2xl border border-slate-800">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h2 className="text-2xl font-black italic uppercase tracking-tighter leading-none mb-1">
            {orientation === 'ALL' ? 'GLOBAL' : orientation}
          </h2>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">PROJECT STATUS</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-500/10 text-emerald-400 px-3 py-1.5 rounded-xl border border-emerald-500/20">
          <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-black uppercase tracking-widest">LIVE</span>
        </div>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-[1.2fr,repeat(3,1fr)] gap-2 text-[9px] font-black text-slate-600 uppercase tracking-widest border-b border-slate-800 pb-4 px-2">
          <span>CONCEPT</span>
          <span className="text-center">TOT</span>
          <span className="text-center">OK</span>
          <span className="text-center">BLK</span>
        </div>

        {data.estadoGlobal.map((metric) => {
          const Icon = metricIcons[metric.key] || BarChart3;
          return (
            <div key={metric.key} className="group transition-all duration-300">
              <div className="grid grid-cols-[1.2fr,repeat(3,1fr)] gap-2 items-center px-2 py-3 rounded-2xl hover:bg-white/5 transition-colors border border-transparent hover:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-slate-800/50 flex items-center justify-center text-slate-400 group-hover:text-sky-400 transition-colors">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 group-hover:text-white transition-colors">{metric.label}</p>
                    <p className="text-xs font-black text-sky-400">{metric.porcentaje}%</p>
                  </div>
                </div>
                <p className="text-xs font-bold text-slate-500 text-center">{metric.total}</p>
                <p className="text-xs font-black text-emerald-400 text-center">{metric.completados}</p>
                <p className="text-xs font-black text-rose-500/80 text-center">{metric.bloqueados}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-12 p-6 rounded-2xl bg-slate-800/30 border border-slate-800/50">
        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 text-center">OVERALL PROGRESS</p>
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-black text-white italic">{data.totales.progresoGeneral}</span>
              <span className="text-2xl font-black text-slate-500">%</span>
            </div>
          </div>
          <TrendingUp className="h-10 w-10 text-sky-500/20" />
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div 
            className="h-full bg-linear-to-r from-sky-600 to-sky-400 transition-all duration-1000 shadow-[0_0_15px_rgba(56,189,248,0.3)]"
            style={{ width: `${data.totales.progresoGeneral}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export const ReportesPage = () => {
  const [orientation, setOrientation] = useState<'ALL' | 'WEST' | 'EAST'>('ALL');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { data, isLoading, error, refetch } = useReporteCableado(orientation);

  if (isLoading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="h-12 w-12 rounded-full border-4 border-slate-200 border-t-[#00A19A] animate-spin" />
          </div>
          <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">LOADING REPORTS...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-8 py-6 text-center max-w-md">
          <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-amber-900 mb-2">Error loading reports</h3>
          <p className="text-sm text-amber-700 mb-6">Could not fetch data from the server.</p>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800 transition-all"
          >
            <RefreshCw className="h-4 w-4" />
            RETRY
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto pb-20 pt-4">
      {/* Top Header Section */}
      <div className="flex flex-wrap items-end justify-between gap-6 mb-12 px-2">
        <div className="flex items-center gap-6">
          <div className="h-16 w-16 rounded-2xl bg-[#0F172A] flex items-center justify-center text-white shadow-lg">
             <BarChart3 className="h-8 w-8" />
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="bg-sky-100 text-sky-700 text-[10px] font-black px-2 py-0.5 rounded border border-sky-200 uppercase">SYSTEM V1.0</span>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  ACTIVE SITE: {orientation === 'ALL' ? 'FULL PROJECT' : `${orientation} SIDE`}
                </span>
              </div>
            </div>
            <h1 className="text-4xl font-black text-[#0F172A] italic uppercase tracking-tighter leading-none">REPORTS:</h1>
            <div className="flex gap-2 mt-4">
              {(['EAST', 'WEST', 'ALL'] as const).map((ori) => {
                const isActive = orientation === 'ALL' || orientation === ori;
                return (
                  <button
                    key={ori}
                    onClick={() => setOrientation(ori)}
                    className={`px-6 py-1.5 rounded-lg text-[10px] font-black border transition-all uppercase tracking-widest ${
                      isActive
                        ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-md'
                        : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {ori}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-black text-slate-600 hover:bg-slate-50 transition-all shadow-sm uppercase tracking-widest">
            <RefreshCw className="h-4 w-4" />
            HISTORY LOGS
          </button>
          <button className="flex items-center gap-2 rounded-xl bg-[#00A19A] px-6 py-3 text-xs font-black text-white hover:opacity-90 transition-all shadow-lg shadow-[#00A19A]/20 uppercase tracking-widest">
            <TrendingUp className="h-4 w-4" />
            EXPORT REPORT
          </button>
        </div>
      </div>

      <div className="flex gap-10 items-start px-2 relative">
        {/* Main Reports Area */}
        <div className={`transition-all duration-500 ease-in-out flex-1 min-w-0`}>
          {data.categorias.map((categoria) => (
            <ReportCard key={categoria.id} categoria={categoria} />
          ))}
          
          <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest px-4 pt-8 border-t border-slate-200">
            <p>© 2026 INFRASTRUCTURE DEPLOYMENT SYSTEM • ALL RIGHTS RESERVED</p>
            <div className="flex gap-6">
              <button className="hover:text-slate-600 transition-colors">DOCUMENTATION</button>
              <button className="hover:text-slate-600 transition-colors">SUPPORT</button>
            </div>
          </div>
        </div>

        {/* Sidebar Analytics Area (Collapsible) */}
        <div 
          className={`transition-all duration-500 ease-in-out sticky top-6 shrink-0 ${
            isSidebarOpen ? 'w-[400px] opacity-100' : 'w-0 opacity-0 pointer-events-none'
          }`}
        >
          <div className="w-[400px] space-y-8">
            <OverallStatusPanel data={data} orientation={orientation} />
            <SiteHighlight orientation={orientation} />
          </div>
        </div>

        {/* Toggle Button - Floating on the right edge */}
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className={`fixed right-6 bottom-10 z-50 h-12 w-12 rounded-full bg-[#0F172A] text-white shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all border border-slate-700 group`}
          title={isSidebarOpen ? "Hide Analytics" : "Show Analytics"}
        >
          {isSidebarOpen ? (
            <ChevronRight className="h-6 w-6 group-hover:translate-x-0.5 transition-transform" />
          ) : (
            <ChevronLeft className="h-6 w-6 group-hover:-translate-x-0.5 transition-transform" />
          )}
        </button>
      </div>
    </div>
  );
};