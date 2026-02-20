import {CheckCircle2,Wrench,Ban,Shield,Wifi,Info,Clock,Zap,Lock,Tag,Award} from 'lucide-react';
import type { EstadisticasPorCables } from '../hooks/useEstadisticasPorCables';
import type { EstadisticasPorHabitacion } from '../hooks/useEstadisticasPorHabitacion';

interface StatCardProps {
  title: string;
  value: number|string;
  percentage: number;
  bgColor: string;
  textColor: string;
  borderColor: string;
  icon: React.ReactNode;
  description?: string;
  size?: 'small' | 'medium' | 'large';
}

const StatCard = ({
  title,
  value,
  percentage,
  bgColor,
  textColor,
  borderColor,
  icon,
  size = 'medium',
}: StatCardProps) => {
  const sizeClasses = {
    small: 'col-span-1',
    medium: 'col-span-1',
    large: 'col-span-2',
  };

  return (
    <div
      className={`relative h-[65px] overflow-hidden ${bgColor} rounded-xl border ${borderColor} p-3 shadow-lg ${sizeClasses[size]}`}
    >
      {/* Contenido */}
      <div className="relative z-10 flex flex-col justify-between h-full">
        {/* Header */}
        <div className="flex items-center gap-1.5">
          <div className={`${textColor} opacity-80 shrink-0`}>{icon}</div>
          <h3 className={`text-[10px] font-bold uppercase tracking-wider ${textColor}`}>{title}</h3>
        </div>

        {/* Valor principal */}
        <div className="flex items-baseline justify-between gap-2">
          <p className={`text-base font-black ${textColor} leading-none`}>{value}</p>
          <span className={`text-[10px] font-bold ${textColor} opacity-70`}>{percentage}%</span>
        </div>
      </div>
    </div>
  );
};

interface DetailedCableCardProps {
  title: string;
  total: number;
  installed: number;
  blocked: number;
  rework: number;
  terminados: number;
  certificados: number;
  inspeccionados: number;
  icon: React.ReactNode;
  bgColor: string;
  textColor: string;
  borderColor: string;
}

const DetailedCableCard = ({
  title,
  total,
  installed,
  blocked,
  rework,
  terminados,
  certificados,
  inspeccionados,
  icon,
  bgColor,
  textColor,
  borderColor,
}: DetailedCableCardProps) => {
  const percentage = total > 0 ? Math.round((installed / total) * 100) : 0;

  return (
    <div className={`relative h-[175px] overflow-hidden ${bgColor} rounded-xl border ${borderColor} p-4 shadow-lg col-span-2`}>
      <div className="relative z-10 flex flex-col h-full gap-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`${textColor} opacity-80 shrink-0`}>{icon}</div>
            <h3 className={`text-xs font-bold uppercase tracking-wider ${textColor}`}>{title} CABLES</h3>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-sm font-black ${textColor}`}>{installed} / {total}</span>
            <span className={`text-xs font-bold ${textColor} opacity-70`}>{percentage}%</span>
          </div>
        </div>

        {/* Grid de estadísticas detalladas */}
        <div className="grid grid-cols-3 gap-2 mt-auto">
          {/* Fila 1 */}
          <div className="flex flex-col gap-1 bg-rose-50 rounded-lg border border-red-400 p-2 shadow-sm">
            <div className="flex items-center gap-1.5 opacity-70">
              <Ban className="w-3 h-3 text-rose-500" />
              <span className="text-[9px] font-bold uppercase text-rose-500 truncate">Blocked</span>
            </div>
            <p className="text-sm font-black text-rose-400 leading-none">{blocked}</p>
          </div>

          <div className="flex flex-col gap-1 bg-yellow-50 rounded-lg border border-yellow-400 p-2 shadow-sm">
            <div className="flex items-center gap-1.5 opacity-70">
              <Wrench className="w-3 h-3 text-yellow-500" />
              <span className="text-[9px] font-bold uppercase text-yellow-500 truncate">Rework</span>
            </div>
            <p className="text-sm font-black text-yellow-500 leading-none">{rework}</p>
          </div>

          <div className="flex flex-col gap-1 bg-emerald-50 rounded-lg border border-emerald-400 p-2 shadow-sm">
            <div className="flex items-center gap-1.5 opacity-70">
              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
              <span className="text-[9px] font-bold uppercase text-emerald-500 truncate">Installed</span>
            </div>
            <p className="text-sm font-black text-emerald-600 leading-none">{installed}</p>
          </div>
          
          {/* Fila 2 */}
          <div className="flex flex-col gap-1 bg-blue-50 rounded-lg border border-blue-400 p-2 shadow-sm">
            <div className="flex items-center gap-1.5 opacity-70">
              <Clock className="w-3 h-3 text-blue-500" />
              <span className="text-[9px] font-bold uppercase text-blue-500 truncate">Terminated</span>
            </div>
            <p className="text-sm font-black text-blue-500 leading-none">{terminados}</p>
          </div>

          <div className="flex flex-col gap-1 bg-indigo-50 rounded-lg border border-indigo-400 p-2 shadow-sm">
            <div className="flex items-center gap-1.5 opacity-70">
              <Award className="w-3 h-3 text-indigo-500" />
              <span className="text-[9px] font-bold uppercase text-indigo-500 truncate">Certified</span>
            </div>
            <p className="text-sm font-black text-indigo-500 leading-none">{certificados}</p>
          </div>

          <div className="flex flex-col gap-1 bg-amber-50 rounded-lg border border-amber-400 p-2 shadow-sm">
            <div className="flex items-center gap-1.5 opacity-70">
              <Zap className="w-3 h-3 text-amber-500" />
              <span className="text-[9px] font-bold uppercase text-amber-500 truncate">Inspected</span>
            </div>
            <p className="text-sm font-black text-amber-500 leading-none">{inspeccionados}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

interface CableCardProps {
  completasInstalacion: number;
  completasTotal: number;
  percentage: number;
}

const CableCard = ({ completasInstalacion, completasTotal, percentage }: CableCardProps) => {
  return (
    <div className="relative h-[85px] overflow-hidden bg-white rounded-xl border border-green-400 p-3 shadow-lg col-span-2">
      {/* Contenido */}
      <div className="relative z-10 flex flex-col justify-between h-full">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#00A19A] opacity-80" />
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#00A19A]">COMPLETED</h3>
          </div>
          <span className="text-xs font-bold text-[#00A19A] opacity-80">{percentage}%</span>
        </div>

        {/* Valor principal y desglose */}
        <div className="flex items-end justify-between">
          <p className="text-2xl font-black text-[#00A19A] leading-none">{completasInstalacion + completasTotal}</p>
          {/* Desglose */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-[#00A19A]">{completasInstalacion}</span>
              <div className="w-2 h-2 rounded-full bg-[#00A19A]/70" />
              <span className="text-[10px] text-[#00A19A]/90 font-medium">In Progress</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-[#00A19A]">{completasTotal}</span>
              <div className="w-2 h-2 rounded-full bg-[#00A19A]" />
              <span className="text-[10px] text-[#00A19A]/90 font-medium">ready</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


interface TarjetasEstadisticasProps {
  stats: EstadisticasPorCables;
  statsHabitaciones: EstadisticasPorHabitacion;
  selectedFloor?: 2 | 3 | 4 | 'ALL';
  orientation?: 'ALL' | 'WEST' | 'EAST';
  activeFilters: string[];
}

export const TarjetasEstadisticas = ({ 
  stats, 
  statsHabitaciones, 
  selectedFloor = 'ALL', 
  orientation = 'ALL',
  activeFilters
}: TarjetasEstadisticasProps) => {
  // Calcular habitaciones disponibles (sin cables instalados o sin estado específico)
  const habitacionesDisponibles = statsHabitaciones.totalHabitaciones 
    - statsHabitaciones.habitacionesIncompletas 
    - statsHabitaciones.habitacionesEnProceso 
    - statsHabitaciones.habitacionesCompletas 
    - statsHabitaciones.habitacionesBloqueadas 
    - statsHabitaciones.habitacionesMantenimiento;

  // Calcular porcentajes
  const porcentajeAvailable = statsHabitaciones.totalHabitaciones > 0
    ? Math.round((habitacionesDisponibles / statsHabitaciones.totalHabitaciones) * 100)
    : 0;
  
  const porcentajeIncomplete = statsHabitaciones.totalHabitaciones > 0
    ? Math.round((statsHabitaciones.habitacionesIncompletas / statsHabitaciones.totalHabitaciones) * 100)
    : 0;
  
  const porcentajeProcess = statsHabitaciones.totalHabitaciones > 0
    ? Math.round((statsHabitaciones.habitacionesEnProceso / statsHabitaciones.totalHabitaciones) * 100)
    : 0;
  
  const porcentajeReady = statsHabitaciones.totalHabitaciones > 0
    ? Math.round((statsHabitaciones.habitacionesCompletas / statsHabitaciones.totalHabitaciones) * 100)
    : 0;
  
  const porcentajeBlocked = statsHabitaciones.totalHabitaciones > 0
    ? Math.round((statsHabitaciones.habitacionesBloqueadas / statsHabitaciones.totalHabitaciones) * 100)
    : 0;
  
  const porcentajeRework = statsHabitaciones.totalHabitaciones > 0
    ? Math.round((statsHabitaciones.habitacionesMantenimiento / statsHabitaciones.totalHabitaciones) * 100)
    : 0;

  const porcentajeTotalCompletas = porcentajeProcess + porcentajeReady;

  const showCabled = activeFilters.includes('All') || activeFilters.includes('Cabled');
  const showCctv = activeFilters.includes('All') || activeFilters.includes('Cameras');
  const showWifi = activeFilters.includes('All') || activeFilters.includes('Wi-Fi') || activeFilters.includes('Peripherals');

  const dynamicTotalCables = (showCabled ? (stats.totalCablesIptv + stats.totalCablesVoip) : 0) +
                             (showCctv ? stats.totalCablesCctv : 0) +
                             (showWifi ? stats.totalCablesWifi : 0);

  const dynamicTotalCablesInstalados = (showCabled ? (stats.totalCablesIptvInstalados + stats.totalCablesVoipInstalados) : 0) +
                                       (showCctv ? stats.totalCablesCctvInstalados : 0) +
                                       (showWifi ? stats.totalCablesWifiInstalados : 0);

  return (
    <div className="flex flex-col gap-3 h-full overflow-y-auto px-1 pb-8">
      {/* Header Principal de Ubicación */}
      <div className="bg-slate-800 rounded-xl py-3 px-4 shadow-lg flex items-center justify-center border border-slate-700 mb-1 sticky top-0 z-30">
        <h2 className="text-sm font-black text-white uppercase tracking-[0.2em] flex items-center gap-2">
          {selectedFloor === 'ALL' ? 'ALL FLOORS' : `FLOOR ${selectedFloor}`}
          {orientation !== 'ALL' && (
            <>
              <span className="text-slate-500 font-light mx-1">|</span>
              <span className="text-[#00A19A]">{orientation}</span>
            </>
          )}
        </h2>
      </div>

      {/* Sección de Resumen Superior (Totales dinámicos por capa) */}
      <div className="grid grid-cols-2 gap-2">
        {showCabled && (
          <StatCard
            title="total rooms"
            value={statsHabitaciones.totalHabitaciones}
            percentage={100}
            bgColor="bg-slate-800"
            textColor="text-white"
            borderColor="border-white"
            icon={<Info className="w-4 h-4" />}
          />
        )}
        <StatCard
          title={showCctv && !showCabled && !showWifi ? "total cctv" : showWifi && !showCabled && !showCctv ? "total wifi" : "total cables"}
          value={`${dynamicTotalCablesInstalados} / ${dynamicTotalCables}`}
          percentage={dynamicTotalCables > 0 ? Math.round((dynamicTotalCablesInstalados / dynamicTotalCables) * 100) : 0}
          bgColor="bg-slate-800"
          textColor="text-white"
          borderColor="border-white"
          icon={<Lock className="w-4 h-4" />}
          size={!showCabled ? 'large' : 'medium'}
        />
      </div>

      {/* Sección de Rooms */}
      {showCabled && (
        <div className="flex flex-col gap-2.5 mt-1">
          <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1 mb-0.5">
            Rooms Status
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {/* Primera fila: Available (slate-300) e Incomplete (orange-500) */}
            <StatCard
              title="available"
              value={habitacionesDisponibles}
              percentage={porcentajeAvailable}
              bgColor="bg-slate-200"
              textColor="text-slate-700"
              borderColor="border-slate-400"
              icon={<Info className="w-4 h-4" />}
            />
            <StatCard
              title="incomplete"
              value={statsHabitaciones.habitacionesIncompletas}
              percentage={porcentajeIncomplete}
              bgColor="bg-orange-50"
              textColor="text-orange-500"
              borderColor="border-orange-400"
              icon={<Clock className="w-4 h-4" />}
            />

            {/* Segunda fila: Completed (grande) - teal con process y ready */}
            <CableCard
              completasInstalacion={statsHabitaciones.habitacionesEnProceso}
              completasTotal={statsHabitaciones.habitacionesCompletas}
              percentage={porcentajeTotalCompletas}
            />

            {/* Tercera fila: Blocked (rose-400) y Maintenance (yellow-500) */}
            <StatCard
              title="blocked"
              value={statsHabitaciones.habitacionesBloqueadas}
              percentage={porcentajeBlocked}
              bgColor="bg-rose-100"
              textColor="text-rose-400"
              borderColor="border-rose-400"
              icon={<Ban className="w-4 h-4" />}
            />
            <StatCard
              title="rework"
              value={statsHabitaciones.habitacionesMantenimiento}
              percentage={porcentajeRework}
              bgColor="bg-yellow-50"
              textColor="text-yellow-500"
              borderColor="border-yellow-400"
              icon={<Wrench className="w-4 h-4" />}
            />
          </div>
        </div>
      )}

      {/* Sección de Detalles de Avance por Capa */}
      <div className="flex flex-col gap-2.5">
        <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1 mb-0.5">
          Detailed Layer Progress
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {showCabled && (
            <>
              <DetailedCableCard
                title="iptv"
                total={stats.totalCablesIptv}
                installed={stats.totalCablesIptvInstalados}
                blocked={stats.totalCablesIptvBlocked}
                rework={stats.totalCablesIptvRework}
                terminados={stats.totalCablesIptvTerminados}
                certificados={stats.totalCablesIptvCertificados}
                inspeccionados={stats.totalCablesIptvInspeccionados}
                icon={<Zap className="w-4 h-4" />}
                bgColor="bg-white"
                textColor="text-slate-800"
                borderColor="border-slate-200"
              />
              <DetailedCableCard
                title="voip"
                total={stats.totalCablesVoip}
                installed={stats.totalCablesVoipInstalados}
                blocked={stats.totalCablesVoipBlocked}
                rework={stats.totalCablesVoipRework}
                terminados={stats.totalCablesVoipTerminados}
                certificados={stats.totalCablesVoipCertificados}
                inspeccionados={stats.totalCablesVoipInspeccionados}
                icon={<Tag className="w-4 h-4" />}
                bgColor="bg-white"
                textColor="text-slate-800"
                borderColor="border-slate-200"
              />
            </>
          )}

          {showCctv && (
            <DetailedCableCard
              title="cctv"
              total={stats.totalCablesCctv}
              installed={stats.totalCablesCctvInstalados}
              blocked={stats.totalCablesCctvBlocked}
              rework={stats.totalCablesCctvRework}
              terminados={stats.totalCablesCctvTerminados}
              certificados={stats.totalCablesCctvCertificados}
              inspeccionados={stats.totalCablesCctvInspeccionados}
              icon={<Shield className="w-4 h-4" />}
              bgColor="bg-white"
              textColor="text-slate-800"
              borderColor="border-slate-200"
            />
          )}

          {showWifi && (
            <DetailedCableCard
              title="wifi"
              total={stats.totalCablesWifi}
              installed={stats.totalCablesWifiInstalados}
              blocked={stats.totalCablesWifiBlocked}
              rework={stats.totalCablesWifiRework}
              terminados={stats.totalCablesWifiTerminados}
              certificados={stats.totalCablesWifiCertificados}
              inspeccionados={stats.totalCablesWifiInspeccionados}
              icon={<Wifi className="w-4 h-4" />}
              bgColor="bg-white"
              textColor="text-slate-800"
              borderColor="border-slate-200"
            />
          )}
        </div>
      </div>

      {/* Resto de las tarjetas */}
      <div className="flex flex-col gap-2.5">
        <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1 mb-0.5">
          Infrastructure Details
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {/* Tipos de cables - CCTV, WIFI, IPTV, VoIP */}
          {showCctv && (
            <StatCard
              title="cctv"
              value={`${stats.totalCablesCctvInstalados} / ${stats.totalCablesCctv}`}
              percentage={stats.totalCablesCctv > 0 ? Math.round((stats.totalCablesCctvInstalados / stats.totalCablesCctv) * 100) : 0}
              bgColor="bg-slate-200"
              textColor="text-slate-700"
              borderColor="border-slate-400"
              icon={<Shield className="w-4 h-4" />}
            />
          )}
          {showWifi && (
            <StatCard
              title="wifi"
              value={`${stats.totalCablesWifiInstalados} / ${stats.totalCablesWifi}`}
              percentage={stats.totalCablesWifi > 0 ? Math.round((stats.totalCablesWifiInstalados / stats.totalCablesWifi) * 100) : 0}
              bgColor="bg-slate-200"
              textColor="text-slate-700"
              borderColor="border-slate-400"
              icon={<Wifi className="w-4 h-4" />}
            />
          )}
          {showCabled && (
            <>
              <StatCard
                title="iptv"
                value={`${stats.totalCablesIptvInstalados} / ${stats.totalCablesIptv}`}
                percentage={stats.totalCablesIptv > 0 ? Math.round((stats.totalCablesIptvInstalados / stats.totalCablesIptv) * 100) : 0}
                bgColor="bg-slate-200"
                textColor="text-slate-700"
                borderColor="border-slate-400"
                icon={<Zap className="w-4 h-4" />}
              />
              <StatCard
                title="voip"
                value={`${stats.totalCablesVoipInstalados} / ${stats.totalCablesVoip}`}
                percentage={stats.totalCablesVoip > 0 ? Math.round((stats.totalCablesVoipInstalados / stats.totalCablesVoip) * 100) : 0}
                bgColor="bg-slate-200"
                textColor="text-slate-700"
                borderColor="border-slate-400"
                icon={<Tag className="w-4 h-4" />}
              />
            </>
          )}
        </div>
      </div>
</div>
  );
};
