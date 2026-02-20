import type { HabitacionConCables } from '../types/types';

interface Props {
  habitacion: HabitacionConCables | null;
  position: { x: number; y: number } | null;
  isVisible: boolean;
}

const HabitacionTooltip = ({ habitacion, position, isVisible }: Props) => {
  if (!isVisible || !habitacion || !position) return null;

  // Calculamos resumen rápido
  const cables = habitacion.cables ?? [];
  const bloqueos = habitacion.bloqueo ?? [];
  // Cada cable tiene 4 "tareas": instalación, certificación, terminación, inspección.
  const total = cables.length * 4;
  const completadas = cables.reduce((acc, c) => {
    return (
      acc +
      (c.instalacion ? 1 : 0) +
      (c.certificacion ? 1 : 0) +
      (c.terminacion ? 1 : 0) +
      (c.inspeccion ? 1 : 0)
    );
  }, 0);
  const porcentaje = total > 0 ? Math.round((completadas / total) * 100) : 0;

  // Derivados de estado por cable
  const hasCables = cables.length > 0;
  const allReady = hasCables && cables.every((c) => c.instalacion && c.certificacion && c.terminacion && c.inspeccion);
  const allInstalled = hasCables && cables.every((c) => c.instalacion);
  const hasIncomplete = hasCables && cables.some((c) => !c.instalacion);

  // Color según estado (leyenda):
  // Bloqueado -> rose, Mantenimiento -> amarillo, Incompleto -> naranja,
  // Proceso -> teal suave, Listo -> teal fuerte, Available -> gris, Sin cables -> gris.
  let statusColor = 'bg-slate-200 text-slate-700 border-slate-300';
  let statusText = 'No cables';

  const isBlocked = (name: string | null) => name ? ['blocked', 'bloqueo'].includes(name.toLowerCase()) : false;
  const isRework = (name: string | null) => name ? ['rework', 'mantenimiento'].includes(name.toLowerCase()) : false;

  const hasBloq = bloqueos.some((b) => isBlocked(b.nombre));
  const hasMant = bloqueos.some((b) => isRework(b.nombre));
  const isAvailable = completadas === 0 && total > 0;

  if (hasBloq) {
    statusColor = 'bg-rose-100 text-rose-700 border-rose-200';
    statusText = 'Blocked';
  } else if (hasMant) {
    statusColor = 'bg-yellow-100 text-yellow-800 border-yellow-200';
    statusText = 'Rework';
  } else if (allReady) {
    statusColor = 'bg-[#00A19A] text-[white] border-[#00A19A]/30';
    statusText = 'Complete (ready)';
  } else if (isAvailable) {
    statusColor = 'bg-slate-200 text-slate-700 border-slate-300';
    statusText = 'Available';
  } else if (hasIncomplete) {
    statusColor = 'bg-orange-100 text-orange-700 border-orange-200';
    statusText = 'Incomplete';
  } else if (allInstalled) {
    statusColor = 'bg-[#00A19A]/10 text-[#00A19A] border-[#00A19A]/25';
    statusText = 'In Progress';
  }

  return (
    <div 
      className="fixed z-30 pointer-events-none flex flex-col items-center"
      style={{
        // position viene en coordenadas del viewport (clientX/clientY)
        left: position.x,
        top: position.y,
        // Anclado desde abajo para que crezca hacia arriba
        transform: 'translate(-80px, calc(-100% - 10px))',
      }}
    >
      <div className="bg-white/95 backdrop-blur shadow-xl rounded-lg border border-slate-300 p-3 min-w-[160px] max-w-[160px] animate-in fade-in zoom-in-95 duration-150">
        
        {/* Título */}
        <div className="text-center border-b border-slate-100 pb-1 mb-2">
          <span className="text-xs text-slate-500 uppercase font-bold tracking-wider">Room</span>
          <div className="text-lg font-bold text-slate-800 leading-tight">{habitacion.numero}</div>
        </div>

        {/* Estado */}
        <div className={`text-xs font-bold px-2 py-1 rounded-full border text-center mb-2 ${statusColor}`}>
          {statusText}
        </div>
      {hasBloq || hasMant ? (
        <div className="text-[11px] text-slate-500 bg-slate-100 border border-slate-200 rounded-md px-2 py-1 mb-2 text-left whitespace-normal wrap-break-word leading-snug">
          {bloqueos
            .filter((b) => isBlocked(b.nombre) || isRework(b.nombre))
            .map((b) => b.observaciones || 'No description')
            .join(' • ')}
        </div>
      ) : null}

        {/* Barra de Progreso Mini */}
        <div className="w-full bg-slate-100 rounded-full h-1.5 mb-1 overflow-hidden">
          <div 
            className="bg-[#00A19A] h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${porcentaje}%` }}
          />
        </div>
        <div className="text-[10px] text-slate-400 text-center font-medium">
          {completadas} of {total} tasks
        </div>
      </div>
      
      {/* Triangulito abajo */}
      <div className="w-3 h-3 bg-white border-r border-b border-slate-200 transform rotate-45 -mt-1.5 shadow-sm"></div>
    </div>
  );
};

export default HabitacionTooltip;