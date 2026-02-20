export type ReporteMetric = {
  key: 'instalacion' | 'certificacion' | 'terminacion' | 'inspeccion';
  label: string;
  total: number;
  completados: number;
  bloqueados: number;
  rework: number;
  porcentaje: number;
  ultimaFecha?: string | null;
  history: Record<string, number>; // Fecha -> cantidad completada hasta esa fecha
};

export type ReporteCategoriaId = 'iptv' | 'voip' | 'wifi' | 'cctv';

export type ReporteCategoria = {
  id: ReporteCategoriaId;
  titulo: string;
  descripcion: string;
  icono: 'tv' | 'phone' | 'wifi' | 'camera';
  totalPuntos: number;
  global: number;
  metrics: ReporteMetric[];
  columnasFechas: string[]; // Las fechas que se mostrarán como columnas
};

export type ReporteCableado = {
  categorias: ReporteCategoria[];
  estadoGlobal: ReporteMetric[];
  columnasFechas: string[];
  totales: {
    totalCables: number;
    instalados: number;
    certificados: number;
    terminados: number;
    inspeccionados: number;
    bloqueados: number;
    rework: number;
    progresoGeneral: number;
  };
};
