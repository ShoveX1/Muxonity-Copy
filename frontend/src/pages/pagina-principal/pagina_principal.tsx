import { useEffect, useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TarjetasEstadisticas } from './componentes/tarjetas_estadisticas';
import { CablesPlano } from '@/features/avance-obra/pages/CablesPlano';
import { RecentActivity } from './componentes/actividades_realizadas';
import { StatusFilters, type StatusFilter } from './componentes/filtro_estados';
import { Header } from '@/components_generales/header';
import { Sidebar } from '@/components_generales/sidebar';
import { useEstadisticasPorCables } from './hooks/useEstadisticasPorCables';
import { useEstadisticasPorHabitacion } from './hooks/useEstadisticasPorHabitacion';
import { Dashboard } from '@/features/dashboard/dashboard';
import { ReportesPage } from '@/features/reportes/ReportesPage';
import { Activations } from '@/features/auth/pages/Activations';
import { jwtDecode } from 'jwt-decode';

interface PaginaPrincipalProps {
  onLogout: () => void;
}

export const PaginaPrincipal = ({ onLogout }: PaginaPrincipalProps) => {
  const [activeTab, setActiveTab] = useState('Overview');
  const [activeFilters, setActiveFilters] = useState<StatusFilter[]>(['Cabled']);
  const [selectedFloor, setSelectedFloor] = useState<2 | 3 | 4 | 'ALL'>(2);
  const [orientation, setOrientation] = useState<'ALL' | 'WEST' | 'EAST'>('ALL');
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(true);

  // Determinar si el usuario es staff
  const isStaff = useMemo(() => {
    const token = localStorage.getItem('access');
    if (!token) return false;
    try {
      const decoded: any = jwtDecode(token);
      return decoded.is_staff === true;
    } catch {
      return false;
    }
  }, []);

  const { data: stats, isLoading: statsLoading } = useEstadisticasPorCables(selectedFloor, orientation);
  const { data: statsHabitaciones, isLoading: statsHabitacionesLoading } = useEstadisticasPorHabitacion(selectedFloor, orientation);

  const layersFromFilters = (filters: StatusFilter[]): Array<'UTP' | 'CCTV' | 'WI-FI'> => {
    if (filters.includes('All')) return ['UTP', 'CCTV', 'WI-FI'];
    const layers: Array<'UTP' | 'CCTV' | 'WI-FI'> = [];
    if (filters.includes('Cabled')) layers.push('UTP');
    if (filters.includes('Cameras')) layers.push('CCTV');
    if (filters.includes('Wi-Fi') || filters.includes('Peripherals')) layers.push('WI-FI');
    return layers.length ? layers : ['UTP'];
  };

  const toggleFilter = (filter: StatusFilter) => {
    setActiveFilters((prev) => {
      if (filter === 'All') {
        const isActive = prev.includes('All');
        return isActive ? ['Cabled'] : ['All', 'Cabled', 'Cameras', 'Wi-Fi'];
      }
      const next = prev.includes(filter) ? prev.filter((f) => f !== filter) : [...prev, filter];
      // Si hay selección manual, quitamos 'Todos'
      return next.filter((f) => f !== 'All').length ? next.filter((f) => f !== 'All') : ['Cabled'];
    });
  };

  // Usar datos por defecto si están cargando
  const defaultStats = {
    totalCablesCctv: 0,
    totalCablesVoip: 0,
    totalCablesIptv: 0,
    totalCablesWifi: 0,
    totalCables: 0,
    totalCablesVoipInstalados: 0,
    totalCablesIptvInstalados: 0,
    totalCablesCctvInstalados: 0,
    totalCablesWifiInstalados: 0,
    totalCablesInstalados: 0,
    totalCablesVoipBlocked: 0,
    totalCablesIptvBlocked: 0,
    totalCablesCctvBlocked: 0,
    totalCablesWifiBlocked: 0,
    totalCablesBlocked: 0,
    totalCablesVoipRework: 0,
    totalCablesIptvRework: 0,
    totalCablesCctvRework: 0,
    totalCablesWifiRework: 0,
    totalCablesRework: 0,
    completasInstalacion: 0,
    completasTotal: 0,
    porcentajeCompletasInstalacion: 0,
    porcentajeCompletasTotal: 0,
    porcentajeBloqueados: 0,
    porcentajeMantenimiento: 0,
  };

  const defaultStatsHabitaciones = {
    totalHabitaciones: 0,
    habitacionesIncompletas: 0,
    habitacionesEnProceso: 0,
    habitacionesCompletas: 0,
    habitacionesBloqueadas: 0,
    habitacionesMantenimiento: 0,
  };

  const displayStats = stats || defaultStats;
  const displayStatsHabitaciones = statsHabitaciones || defaultStatsHabitaciones;
  const isLoading = statsLoading || statsHabitacionesLoading;

  // Sin router: ajustar la URL para que exista un endpoint /reportes
  useEffect(() => {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('reportes')) {
      setActiveTab('Reports');
    }
  }, []);

  useEffect(() => {
    const newPath = activeTab === 'Reports' ? '/reportes' : '/';
    window.history.replaceState({}, '', newPath);
  }, [activeTab]);

  const renderTabContent = () => {
    if (activeTab === 'Reports') {
      return <ReportesPage />;
    }

    if (activeTab === 'Dashboard') {
      return <Dashboard />;
    }

    if (activeTab === 'Activations' && isStaff) {
      return <Activations />;
    }

    // Overview (por defecto)
    return (
      <>
        <div className="flex gap-4 items-stretch overflow-hidden relative">
          {/* Sección del plano interactivo */}
          <div className="flex-1 h-[90vh] bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col min-w-0 transition-all duration-500 ease-in-out">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                {(['EAST', 'WEST', 'ALL'] as const).map((ori) => {
                  const isActive = orientation === 'ALL' || orientation === ori;
                  return (
                    <button
                      key={ori}
                      onClick={() => setOrientation(ori)}
                      className={`px-6 py-1.5 rounded-lg text-[10px] font-black border transition-all uppercase tracking-widest ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                          : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {ori}
                    </button>
                  );
                })}
              </div>
              <h3 className="text-lg font-black text-slate-900 italic uppercase tracking-tighter">Interactive Project Plan</h3>
            </div>
            <StatusFilters activeFilters={activeFilters} onToggle={toggleFilter} />
          </div>
            <div className="w-full flex-1 min-h-0 rounded-lg overflow-hidden border border-slate-200">
            <CablesPlano
              activeLayer={layersFromFilters(activeFilters)}
              selectedFloor={selectedFloor}
              onFloorChange={setSelectedFloor}
              orientation={orientation}
            />
            </div>
          </div>

          {/* Tarjetas de estadísticas (Collapsible con botón integrado) */}
          <div className="relative flex items-center">
            {/* Botón de Toggle - Pegado al lado izquierdo del div de stats */}
            <button 
              onClick={() => setIsStatsOpen(!isStatsOpen)}
              className="absolute -left-8 z-50 h-10 w-8 rounded-l-xl bg-slate-900 text-white shadow-xl flex items-center justify-center hover:bg-slate-800 active:scale-95 transition-all border-y border-l border-slate-700 group"
              title={isStatsOpen ? "Hide Statistics" : "Show Statistics"}
            >
              {isStatsOpen ? (
                <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              ) : (
                <ChevronLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
              )}
            </button>

            <div 
              className={`transition-all duration-500 ease-in-out shrink-0 overflow-hidden ${
                isStatsOpen ? 'w-[350px] opacity-100' : 'w-0 opacity-0'
              }`}
            >
              <div className="w-[350px] h-[90vh] min-h-[80vh] p-2">
                {isLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest">Loading stats...</p>
                  </div>
                ) : (
                <TarjetasEstadisticas 
                  stats={displayStats} 
                  statsHabitaciones={displayStatsHabitaciones}
                  selectedFloor={selectedFloor}
                  orientation={orientation}
                  activeFilters={activeFilters}
                />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Actividades recientes */}
        <RecentActivity />
      </>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Sidebar 
        activeTab={activeTab} 
        onTabChange={setActiveTab}
        onExpandedChange={setIsSidebarExpanded}
      />
      <div className={`flex-1 transition-all duration-300 ${isSidebarExpanded ? 'ml-64' : 'ml-20'}`}>
        <Header 
          onLogout={onLogout} 
          onActivationsClick={() => isStaff && setActiveTab('Activations')}
          isStaff={isStaff}
        />
        <main className="p-4 lg:p-6 space-y-6">
          {renderTabContent()}
        </main>
      </div>
    </div>
  );
};
