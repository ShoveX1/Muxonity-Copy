import { Cable, Wifi, Shield, Tv } from 'lucide-react';
import type { EstadisticasCables } from '../hooks/useEstadisticasCompletas';

interface CablesProgressProps {
  estadisticas: EstadisticasCables;
}

export const CablesProgress = ({ estadisticas }: CablesProgressProps) => {
  const tiposCables = [
    {
      nombre: 'IPTv',
      icon: <Tv className="w-5 h-5" />,
      color: '#000000',
      total: estadisticas.totalCablesIptv,
      instalados: estadisticas.totalCablesIptvInstalados,
    },
    {
      nombre: 'VoIP',
      icon: <Cable className="w-5 h-5" />,
      color: '#000000',
      total: estadisticas.totalCablesVoip,
      instalados: estadisticas.totalCablesVoipInstalados,
    },
    {
      nombre: 'CCTV',
      icon: <Shield className="w-5 h-5" />,
      color: '#000000',
      total: estadisticas.totalCablesCctv,
      instalados: estadisticas.totalCablesCctvInstalados,
    },
    {
      nombre: 'WIFI',
      icon: <Wifi className="w-5 h-5" />,
      color: '#000000',
      total: estadisticas.totalCablesWifi,
      instalados: estadisticas.totalCablesWifiInstalados,
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
        <Cable className="w-5 h-5 text-[#00A19A]" />
        Cable Progress by Type
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {tiposCables.map((tipo) => {
          const porcentaje = tipo.total > 0 ? Math.round((tipo.instalados / tipo.total) * 100) : 0;
          return (
            <div key={tipo.nombre} className="border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-slate-100">
                  <div className="text-slate-700">{tipo.icon}</div>
                </div>
                <div>
                  <h4 className="font-bold text-slate-800">{tipo.nombre}</h4>
                  <p className="text-xs text-slate-500">Cables</p>
                </div>
              </div>

              <div className="mb-2">
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-slate-600">Installed</span>
                  <span className="font-bold text-slate-800">
                    {tipo.instalados} / {tipo.total}
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2.5">
                  <div
                    className="h-2.5 rounded-full transition-all duration-500"
                    style={{
                      width: `${porcentaje}%`,
                      backgroundColor: tipo.color,
                    }}
                  />
                </div>
              </div>

              <div className="text-center">
                <span className="text-2xl font-bold" style={{ color: tipo.color }}>
                  {porcentaje}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Resumen General */}
      <div className="pt-6 border-t border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-slate-50 rounded-lg">
            <p className="text-sm text-slate-600 mb-1">Total Cables</p>
            <p className="text-2xl font-bold text-slate-800">{estadisticas.totalCables}</p>
          </div>
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-600 mb-1">Installed</p>
            <p className="text-2xl font-bold text-blue-700">{estadisticas.totalCablesInstalados}</p>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <p className="text-sm text-red-600 mb-1">Blocked / Rework</p>
            <p className="text-2xl font-bold text-red-700">
              {estadisticas.totalCablesBlocked + estadisticas.totalCablesRework}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
