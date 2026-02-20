import { useQuery } from '@tanstack/react-query';
import type { PasilloCableInfo } from '../hooks/useSelectorPasillo';
import { getPerifericosSeguridad, getPerifericosWifi } from '../services/avanceService';

interface Props {
  cable: PasilloCableInfo | null;
  position: { x: number; y: number } | null;
  isVisible: boolean;
}

const PasilloTooltip = ({ cable, position, isVisible }: Props) => {
  // IMPORTANTE: Los hooks deben llamarse siempre, antes de cualquier early return
  // Obtener periférico relacionado
  const { data: perifericos } = useQuery({
    queryKey: ['perifericos', cable?.layer, cable?.cable.id],
    queryFn: async () => {
      if (!cable) return [];
      const cableId = cable.cable.id;
      if (cable.layer === 'CCTV') {
        return await getPerifericosSeguridad(cableId);
      } else if (cable.layer === 'WI-FI') {
        return await getPerifericosWifi(cableId);
      }
      return [];
    },
    enabled: !!(isVisible && cable && position), // Solo habilitar cuando todo esté disponible
  });

  // Early return después de los hooks
  if (!isVisible || !cable || !position) return null;

  const { cable: data, layer, pasillo, label } = cable;

  const periferico = perifericos && perifericos.length > 0 ? perifericos[0] : null;

  const translate = (value: string | null | undefined) => {
    if (!value) return '';
    return value
      .replace(/OESTE/gi, 'WEST')
      .replace(/PISO/gi, 'FLOOR')
      .replace(/NORTE/gi, 'NORTH')
      .replace(/SUR/gi, 'SOUTH')
      .replace(/ESTE/gi, 'EAST');
  };

  const corridorText = translate(pasillo);
  const floorText = translate(label ?? '');

  // Calcular tareas completadas
  // Cable: instalacion + certificacion + terminacion + inspeccion = 4 tareas
  // Periférico: instalacion + certificacion + terminacion + inspeccion = 4 tareas (si existe)
  const cableTasks = 
    (data.instalacion ? 1 : 0) + 
    (data.certificacion ? 1 : 0) + 
    (data.terminacion ? 1 : 0) + 
    (data.inspeccion ? 1 : 0);
  
  const perifericoTasks = periferico
    ? (periferico.instalacion ? 1 : 0) +
      (periferico.certificacion ? 1 : 0) +
      (periferico.terminacion ? 1 : 0) +
      (periferico.inspeccion ? 1 : 0)
    : 0;

  const totalTasks = 4 + (periferico ? 4 : 0);
  const completedTasks = cableTasks + perifericoTasks;

  // Verificar bloqueos del cable y periférico
  const bloqueoCable = data.bloqueo;
  const observacionesCable = data.observaciones;
  const bloqueoPeriferico = periferico?.bloqueo;
  const observacionesPeriferico = periferico?.observaciones;
  
  const isBlockedStr = (s: string | null | undefined) => s ? ['blocked', 'bloqueo'].includes(s.toLowerCase()) : false;
  const isReworkStr = (s: string | null | undefined) => s ? ['rework', 'mantenimiento'].includes(s.toLowerCase()) : false;

  // Prioridad: si hay bloqueo en cable o periférico, mostrar ese estado
  const hasBloqueo = isBlockedStr(bloqueoCable) || isBlockedStr(bloqueoPeriferico);
  const hasRework = isReworkStr(bloqueoCable) || isReworkStr(bloqueoPeriferico);
  
  // Usar observaciones del bloqueo activo (prioridad al cable si ambos tienen bloqueo)
  const observaciones = bloqueoCable ? observacionesCable : (bloqueoPeriferico ? observacionesPeriferico : null);

  // Determinar estado:
  // Prioridad: Bloqueo > Rework > Complete > Available > In Progress
  const allComplete = completedTasks === totalTasks && totalTasks > 0;
  const isAvailable = completedTasks === 0 && totalTasks > 0;
  
  let statusText = 'In Progress';
  let statusColor = 'bg-[#00A19A]/10 text-[#00A19A] border-[#00A19A]/25';
  
  if (hasBloqueo) {
    statusText = 'Blocked';
    statusColor = 'bg-rose-100 text-rose-700 border-rose-200';
  } else if (hasRework) {
    statusText = 'Rework';
    statusColor = 'bg-yellow-100 text-yellow-800 border-yellow-200';
  } else if (allComplete) {
    statusText = 'Complete';
    statusColor = 'bg-[#00A19A] text-white border-[#00A19A]/30';
  } else if (isAvailable) {
    statusText = 'Available';
    statusColor = 'bg-slate-200 text-slate-700 border-slate-300';
  }

  return (
    <div
      className="fixed z-30 pointer-events-none flex flex-col items-center"
      style={{
        left: position.x,
        top: position.y,
        transform: 'translate(-78px, -215px)',
      }}
    >
      <div className="bg-white/95 backdrop-blur shadow-xl rounded-lg border border-slate-300 p-3 min-w-[160px] animate-in fade-in zoom-in-95 duration-150">
        <div className="text-center border-b border-slate-100 pb-1 mb-2">
          <span className="text-xs text-slate-500 uppercase font-bold tracking-wider">{layer}</span>
          <div className="text-sm font-bold text-slate-800 leading-tight">{data.nombre_cable}</div>
          <div className="text-[11px] text-slate-500">ID: {data.numero_cable}</div>
        </div>

        <div className={`text-xs font-bold px-2 py-1 rounded-full border text-center mb-2 ${statusColor}`}>
          {statusText}
        </div>

        {/* Mostrar observaciones si hay bloqueo o rework */}
        {(hasBloqueo || hasRework) && observaciones ? (
          <div className="text-[11px] text-slate-500 bg-slate-100 border border-slate-200 rounded-md px-2 py-1 mb-2 text-left whitespace-normal wrap-break-word leading-snug">
            {observaciones}
          </div>
        ) : null}

        {/* Barra de Progreso Mini */}
        <div className="w-full bg-slate-100 rounded-full h-1.5 mb-1 overflow-hidden">
          <div 
            className="bg-[#00A19A] h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}%` }}
          />
        </div>
        <div className="text-[10px] text-slate-400 text-center font-medium mb-2">
          {completedTasks} of {totalTasks} tasks
        </div>

        <div className="text-[11px] text-slate-500 space-y-0.5">
          <div>Corridor: {corridorText || pasillo}</div>
          <div>Floor: {floorText || label || '-'}</div>
        </div>
      </div>
      <div className="w-3 h-3 bg-white border-r border-b border-slate-200 transform rotate-45 -mt-1.5 shadow-sm"></div>
    </div>
  );
};

export default PasilloTooltip;
