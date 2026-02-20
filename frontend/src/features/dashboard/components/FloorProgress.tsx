import { Building } from 'lucide-react';
import type { EstadisticasPiso } from '../hooks/useEstadisticasCompletas';

interface FloorProgressProps {
  pisos: EstadisticasPiso[];
}

export const FloorProgress = ({ pisos }: FloorProgressProps) => {
  if (pisos.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Progress by Floor</h3>
        <p className="text-slate-500 text-center py-4">Select "All floors" to see the breakdown</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
        <Building className="w-5 h-5 text-[#00A19A]" />
        Progress by Floor
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pisos.map((piso) => (
          <div
            key={piso.piso}
            className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-lg font-bold text-slate-800">Floor {piso.piso}</h4>
              <span className="text-2xl font-bold text-[#00A19A]">{piso.porcentajeCompleto}%</span>
            </div>

            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Completed</span>
                <span className="font-semibold text-green-600">{piso.completas}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">In Process</span>
                <span className="font-semibold text-orange-600">{piso.enProceso}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Incomplete</span>
                <span className="font-semibold text-yellow-600">{piso.incompletas}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Blocked</span>
                <span className="font-semibold text-red-600">{piso.bloqueadas}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Rework</span>
                <span className="font-semibold text-amber-600">{piso.mantenimiento}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span>Cables</span>
                <span>
                  {piso.cablesInstalados} / {piso.totalCables} installed
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: `${
                      piso.totalCables > 0 ? Math.round((piso.cablesInstalados / piso.totalCables) * 100) : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-200">
              <div className="text-xs text-slate-500">
                Total rooms: <span className="font-semibold text-slate-700">{piso.totalHabitaciones}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
