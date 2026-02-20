import { useState } from 'react';
import { useEstadisticasCompletas } from './hooks/useEstadisticasCompletas';
import { MetricCard } from './components/MetricCard';
import { ProgressChart } from './components/ProgressChart';
import { FloorProgress } from './components/FloorProgress';
import { CablesProgress } from './components/CablesProgress';
import { PerifericosStats } from './components/PerifericosStats';
import { ActivityTimeline } from './components/ActivityTimeline';
import { TrendingUp, Building, Cable, BarChart3 } from 'lucide-react';

export const Dashboard = () => {
  const [selectedPiso, setSelectedPiso] = useState<number | 'ALL'>('ALL');
  const { data, isLoading, error } = useEstadisticasCompletas(selectedPiso);

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00A19A] mx-auto mb-4"></div>
            <p className="text-slate-600">Loading statistics...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          <p className="font-semibold mb-2">Error loading data</p>
          <p className="text-sm mb-3">{error.message}</p>
          <div className="text-xs text-red-600 bg-red-100 p-2 rounded mt-2">
            <p className="font-semibold mb-1">Possible causes:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Backend server is not running</li>
              <li>Some API is not available (avance-obra, avance-obra-cctv, avance-obra-wifi, perifericos-seguridad, perifericos-wifi)</li>
              <li>Database error (pending migrations)</li>
              <li>Connection problem</li>
            </ul>
            <p className="mt-2 font-semibold">Solution:</p>
            <p className="text-xs">Check the browser console (F12) for more error details.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const {
    progresoGeneral,
    estadisticasHabitaciones,
    estadisticasCables,
    estadisticasPorPiso,
    estadisticasPerifericos,
  } = data;

  return (
    <div className="max-w-[1600px] mx-auto p-6 space-y-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-[#00A19A]" />
            Progress Dashboard
          </h1>
          <p className="text-slate-600 mt-1">Complete monitoring of construction progress</p>
        </div>

        {/* Filtro de piso */}
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-slate-700">Filter by floor:</label>
          <select
            value={selectedPiso}
            onChange={(e) => setSelectedPiso(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
            className="px-4 py-2 border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00A19A]"
          >
            <option value="ALL">All floors</option>
            <option value="2">Floor 2</option>
            <option value="3">Floor 3</option>
            <option value="4">Floor 4</option>
          </select>
        </div>
      </div>

      {/* KPI Cards - Progreso General */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="General Progress"
          value={`${progresoGeneral.porcentajeCompleto}%`}
          subtitle={`${progresoGeneral.completas} of ${progresoGeneral.total} rooms`}
          icon={<TrendingUp className="w-6 h-6" />}
          color="bg-[#00A19A]"
          trend={progresoGeneral.porcentajeCompleto}
        />
        <MetricCard
          title="Completed Rooms"
          value={estadisticasHabitaciones.habitacionesCompletas}
          subtitle={`${estadisticasHabitaciones.totalHabitaciones} total`}
          icon={<Building className="w-6 h-6" />}
          color="bg-green-500"
        />
        <MetricCard
          title="Installed Cables"
          value={estadisticasCables.totalCablesInstalados}
          subtitle={`${estadisticasCables.totalCables} total`}
          icon={<Cable className="w-6 h-6" />}
          color="bg-blue-500"
        />
        <MetricCard
          title="In Process"
          value={estadisticasHabitaciones.habitacionesEnProceso}
          subtitle="Installation in progress"
          icon={<BarChart3 className="w-6 h-6" />}
          color="bg-orange-500"
        />
      </div>

      {/* Gráficos de Progreso */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProgressChart
          title="Progress by Status"
          data={[
            { label: 'Available', value: estadisticasHabitaciones.habitacionesDisponibles, color: '#cbd5e1' },
            { label: 'Incomplete', value: estadisticasHabitaciones.habitacionesIncompletas, color: '#f97316' },
            { label: 'Completed (process)', value: estadisticasHabitaciones.habitacionesEnProceso, color: 'rgba(0, 161, 154, 0.7)' },
            { label: 'Completed (ready)', value: estadisticasHabitaciones.habitacionesCompletas, color: '#00A19A' },
            { label: 'Blocked', value: estadisticasHabitaciones.habitacionesBloqueadas, color: '#fb7185' },
            { label: 'Rework', value: estadisticasHabitaciones.habitacionesMantenimiento, color: '#eab308' },
          ]}
          total={estadisticasHabitaciones.totalHabitaciones}
        />

        <ProgressChart
          title="Cable Progress"
          data={[
            { label: 'IPTv Installed', value: estadisticasCables.totalCablesIptvInstalados, color: '#000000' },
            { label: 'VoIP Installed', value: estadisticasCables.totalCablesVoipInstalados, color: '#000000' },
            { label: 'CCTV Installed', value: estadisticasCables.totalCablesCctvInstalados, color: '#000000' },
            { label: 'WIFI Installed', value: estadisticasCables.totalCablesWifiInstalados, color: '#000000' },
          ]}
          total={estadisticasCables.totalCables}
        />
      </div>

      {/* Progreso por Piso */}
      <FloorProgress pisos={estadisticasPorPiso} />

      {/* Progreso de Cables Detallado */}
      <CablesProgress estadisticas={estadisticasCables} />

      {/* Estadísticas de Periféricos */}
      <PerifericosStats estadisticas={estadisticasPerifericos} />

      {/* Timeline de Actividades */}
      <ActivityTimeline />
    </div>
  );
};
