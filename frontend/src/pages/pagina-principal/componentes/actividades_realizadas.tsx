import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { Building, EthernetPort } from 'lucide-react';
import { useAvanceObra } from '@/features/avance-obra/hooks/useAvanceObra';
import { useActividadesRecientes } from '../hooks/useActividadesRecientes';
import type { ActivityItem } from '../services/actividadesService';

type MetricCardProps = {
  title: string;
  total: number;
  icon: ReactNode;
  details: ReactNode;
};

const MetricCard = ({ title, total, icon, details }: MetricCardProps) => {
  return (
    <div className="relative flex items-start gap-4 p-4 bg-white rounded-lg border border-slate-200 shadow-sm h-full">
      {/* Total en esquina */}
      <div className="absolute top-3 right-4 text-2xl font-bold text-slate-600 leading-none">
        {total}
      </div>

      <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-[#00A19A]/15 text-[#00A19A]">
        {icon}
      </div>

      <div className="flex-1 min-w-0 pr-12">
        <div className="font-semibold text-slate-800 leading-tight">{title}</div>
        <div className="text-sm text-slate-600 mt-1">{details}</div>
      </div>
    </div>
  );
};

const ActivityItemComponent = ({ habitacion, piso, descripcion, tiempo, tipo }: ActivityItem) => {
  const iconColors = {
    complete: 'bg-[#00A19A]/15 text-[#00A19A]',
    incomplete: 'bg-red-100 text-red-600',
    blocked: 'bg-slate-100 text-slate-600',
  };

  return (
    <div className="flex items-start gap-4 p-4 bg-white rounded-lg border border-slate-200 hover:shadow-md transition-shadow">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconColors[tipo]}`}>
        <Building className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-slate-800">Room {habitacion}</span>
          <span className="text-sm text-slate-500">Floor {piso}</span>
        </div>
        <p className="text-sm text-slate-600 mb-1">{descripcion}</p>
        <p className="text-xs text-slate-400">{tiempo}</p>
      </div>
    </div>
  );
};

export const RecentActivity = () => {
  const { data: activities = [] } = useActividadesRecientes();

  const { data: reporte } = useAvanceObra();

  const metricCards = useMemo(() => {
    const pisos = reporte ?? [];
    const cablesInstaladosPorPiso = new Map<number, number>();
    const tipoIndex = new Map<string, 0 | 1>();

    let cablesInstalados = 0;
    let cablesIpt = 0;
    let cablesVoip = 0;
    let habitacionesCon1CableInstalado = 0;
    let habitacionesCon2CablesInstalados = 0;
    let totalHabitaciones = 0;

    for (const piso of pisos) {
      const p = piso.piso ?? null;
      for (const hab of piso.habitaciones ?? []) {
        totalHabitaciones += 1;
        const cables = hab.cables ?? [];
        const instalados = cables.filter((c) => c.instalacion).length;
        cablesInstalados += instalados;

        // Conteo por tipo (IPT / VoIP) usando SOLO lo que trae la API (sin depender del texto del nombre).
        // La API expone el tipo como `nombre_cable` (backend: tipo_cable.nombre).
        // Regla: el PRIMER tipo detectado en el reporte = IPT, el SEGUNDO = VoIP.
        // Esto evita errores si en producción cambian los nombres.
        // Nota: si existieran más de 2 tipos, solo se consideran los 2 primeros.
        for (const c of cables) {
          const tipo = (c.nombre_cable ?? '').trim();
          if (tipo && !tipoIndex.has(tipo) && tipoIndex.size < 2) {
            tipoIndex.set(tipo, (tipoIndex.size as 0 | 1));
          }
          if (!c.instalacion) continue;
          const idx = tipo ? tipoIndex.get(tipo) : undefined;
          if (idx === 0) cablesIpt += 1;
          else if (idx === 1) cablesVoip += 1;
        }

        // Conteo por habitación (asumiendo 2 cables esperados por habitación)
        if (instalados === 1) habitacionesCon1CableInstalado += 1;
        if (instalados === 2) habitacionesCon2CablesInstalados += 1;
        if (p != null) {
          cablesInstaladosPorPiso.set(p, (cablesInstaladosPorPiso.get(p) ?? 0) + instalados);
        }
      }
    }

    const piso2 = cablesInstaladosPorPiso.get(2) ?? 0;
    const piso3 = cablesInstaladosPorPiso.get(3) ?? 0;
    const piso4 = cablesInstaladosPorPiso.get(4) ?? 0;

    // Orden: Habitaciones primero, luego Cables (total + pisos 2/3/4) = 5 cards.
    return [
      {
        id: 'habitaciones',
        title: 'Rooms',
        total: totalHabitaciones,
        icon: <Building className="w-5 h-5" />,
        details: (
          <div className="text-xs leading-snug">
            <div>{habitacionesCon2CablesInstalados} rooms with 2 cables</div>
            <div>{habitacionesCon1CableInstalado} rooms with 1 cable</div>
          </div>
        ),
      },
      {
        id: 'cables-total',
        title: 'UTP Cables',
        total: cablesInstalados,
        icon: <EthernetPort className="w-5 h-5" />,
        details: (
          <div className="text-xs leading-snug">
            <div>{cablesIpt} IPT cables</div>
            <div>{cablesVoip} VoIP cables</div>
          </div>
        ),
      },
      {
        id: 'cables-piso-2',
        title: 'Cables',
        total: piso2,
        icon: <EthernetPort className="w-5 h-5" />,
        details: <span className="text-xs">Floor 2</span>,
      },
      {
        id: 'cables-piso-3',
        title: 'Cables',
        total: piso3,
        icon: <EthernetPort className="w-5 h-5" />,
        details: <span className="text-xs">Floor 3</span>,
      },
      {
        id: 'cables-piso-4',
        title: 'Cables',
        total: piso4,
        icon: <EthernetPort className="w-5 h-5" />,
        details: <span className="text-xs">Floor 4</span>,
      },
    ];
  }, [reporte]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-lg font-bold text-slate-800 mb-4">Recent Activities</h3>
      <div className="max-h-[400px] overflow-y-auto">
        {/* 5 Cards (Habitaciones primero, luego Cables) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 mb-4 items-stretch">
          {metricCards.map((c) => (
            <MetricCard key={c.id} title={c.title} total={c.total} icon={c.icon} details={c.details} />
          ))}
        </div>
        
        {/* Actividades del backend */}
        <div className="space-y-3">
          {activities.length > 0 && activities.map((activity) => (
            <ActivityItemComponent key={activity.id} {...activity} />
          ))}
        </div>
      </div>
    </div>
  );
};

