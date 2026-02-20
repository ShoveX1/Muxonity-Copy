import { Shield, Wifi } from 'lucide-react';
import type { EstadisticasPerifericos } from '../hooks/useEstadisticasCompletas';

interface PerifericosStatsProps {
  estadisticas: EstadisticasPerifericos;
}

export const PerifericosStats = ({ estadisticas }: PerifericosStatsProps) => {
  const porcentajeSeguridad =
    estadisticas.totalSeguridad > 0
      ? Math.round((estadisticas.instaladosSeguridad / estadisticas.totalSeguridad) * 100)
      : 0;
  const porcentajeWifi =
    estadisticas.totalWifi > 0 ? Math.round((estadisticas.instaladosWifi / estadisticas.totalWifi) * 100) : 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-lg font-bold text-slate-800 mb-6">Peripheral Statistics</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Periféricos de Seguridad */}
        <div className="border border-slate-200 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Shield className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800">Security Peripherals</h4>
              <p className="text-sm text-slate-500">CCTV</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-slate-600">Installed</span>
                <span className="font-bold text-slate-800">
                  {estadisticas.instaladosSeguridad} / {estadisticas.totalSeguridad}
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-3">
                <div
                  className="bg-green-500 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${porcentajeSeguridad}%` }}
                />
              </div>
            </div>

            <div className="text-center pt-2">
              <span className="text-3xl font-bold text-green-600">{porcentajeSeguridad}%</span>
            </div>
          </div>
        </div>

        {/* Periféricos WIFI */}
        <div className="border border-slate-200 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-amber-100 rounded-lg">
              <Wifi className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800">WIFI Peripherals</h4>
              <p className="text-sm text-slate-500">Access Points</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-slate-600">Installed</span>
                <span className="font-bold text-slate-800">
                  {estadisticas.instaladosWifi} / {estadisticas.totalWifi}
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-3">
                <div
                  className="bg-amber-500 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${porcentajeWifi}%` }}
                />
              </div>
            </div>

            <div className="text-center pt-2">
              <span className="text-3xl font-bold text-amber-600">{porcentajeWifi}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Resumen */}
      <div className="mt-6 pt-6 border-t border-slate-200">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <p className="text-sm text-slate-600 mb-1">Total Peripherals</p>
            <p className="text-xl font-bold text-slate-800">
              {estadisticas.totalSeguridad + estadisticas.totalWifi}
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-600 mb-1">Total Installed</p>
            <p className="text-xl font-bold text-green-600">
              {estadisticas.instaladosSeguridad + estadisticas.instaladosWifi}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
