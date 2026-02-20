import { Clock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { useAvanceObra } from '@/features/avance-obra/hooks/useAvanceObra';
import type { HabitacionConCables } from '@/features/avance-obra/types/types';

export const ActivityTimeline = () => {
  const { data: reporte, isLoading } = useAvanceObra();

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Recent Activities</h3>
        <div className="text-center py-8 text-slate-500">Loading...</div>
      </div>
    );
  }

  // Obtener las últimas 10 habitaciones con actividad reciente
  const obtenerActividadesRecientes = (): Array<{
    habitacion: string;
    piso: number;
    accion: string;
    fecha: string;
    tipo: 'complete' | 'incomplete' | 'blocked' | 'progress';
  }> => {
    if (!reporte) return [];

    const actividades: Array<{
      habitacion: string;
      piso: number;
      accion: string;
      fecha: string;
      tipo: 'complete' | 'incomplete' | 'blocked' | 'progress';
    }> = [];

    reporte.forEach((piso) => {
      const pisoNum = piso.piso ?? 0;
      piso.habitaciones.forEach((hab: HabitacionConCables) => {
        const cables = hab.cables ?? [];

        // Buscar la fecha más reciente entre todas las fechas de los cables
        const fechas: string[] = [];
        cables.forEach((cable) => {
          if (cable.fecha_instalacion) fechas.push(cable.fecha_instalacion);
          if (cable.fecha_certificacion) fechas.push(cable.fecha_certificacion);
          if (cable.fecha_terminacion) fechas.push(cable.fecha_terminacion);
          if (cable.fecha_inspeccion) fechas.push(cable.fecha_inspeccion);
        });

        if (fechas.length > 0) {
          const fechaMasReciente = fechas.sort().reverse()[0];
          const todosCompletos = cables.every(
            (c) => c.instalacion && c.certificacion && c.terminacion && c.inspeccion,
          );
          const tieneBloqueo = hab.bloqueo?.some((b) => b.nombre && ['bloqueo', 'blocked'].includes(b.nombre.toLowerCase())) || false;

          let accion = '';
          let tipo: 'complete' | 'incomplete' | 'blocked' | 'progress' = 'progress';

          if (tieneBloqueo) {
            accion = 'Room blocked';
            tipo = 'blocked';
          } else if (todosCompletos) {
            accion = 'Room completed';
            tipo = 'complete';
          } else {
            const instalados = cables.filter((c) => c.instalacion).length;
            if (instalados === 1) {
              accion = 'Partial installation';
              tipo = 'incomplete';
            } else {
              accion = 'In process';
              tipo = 'progress';
            }
          }

          actividades.push({
            habitacion: String(hab.numero),
            piso: pisoNum,
            accion,
            fecha: fechaMasReciente,
            tipo,
          });
        }
      });
    });

    // Ordenar por fecha más reciente y tomar las primeras 10
    return actividades
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
      .slice(0, 10);
  };

  const actividades = obtenerActividadesRecientes();

  const getIcon = (tipo: string) => {
    switch (tipo) {
      case 'complete':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'incomplete':
        return <XCircle className="w-5 h-5 text-yellow-500" />;
      case 'blocked':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-blue-500" />;
    }
  };

  const formatFecha = (fecha: string) => {
    try {
      const date = new Date(fecha);
      return date.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return fecha;
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-lg font-bold text-slate-800 mb-6">Recent Activities</h3>

      {actividades.length === 0 ? (
        <div className="text-center py-8 text-slate-500">No recent activities</div>
      ) : (
        <div className="space-y-4">
          {actividades.map((actividad, index) => (
            <div key={index} className="flex items-start gap-4 p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
              <div className="mt-0.5">{getIcon(actividad.tipo)}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-slate-800">Room {actividad.habitacion}</span>
                  <span className="text-sm text-slate-500">Floor {actividad.piso}</span>
                </div>
                <p className="text-sm text-slate-600 mb-1">{actividad.accion}</p>
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatFecha(actividad.fecha)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
