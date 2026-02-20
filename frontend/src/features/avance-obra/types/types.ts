export type Cable = {
  id: number;
  nombre_cable: string;
  capa_cable?: string;
  orientacion?: string;
  instalacion: boolean;
  fecha_instalacion: string | null;
  certificacion: boolean;
  fecha_certificacion: string | null;
  terminacion: boolean;
  fecha_terminacion: string | null;
  inspeccion: boolean;
  fecha_inspeccion: string | null;
  bloqueo?: string | null;
  observaciones?: string | null;
};

export type BloqueoCable = {
  id: number;
  nombre: string;
  observaciones: string | null;
};

export type HabitacionConCables = {
  // En el backend `Habitacion.numero` es CharField, puede llegar como string.
  numero: string | number;
  orientacion: string;
  cables: Cable[];
  bloqueo: BloqueoCable[];
};

export type Piso = {
  label: string;
  piso?: number | null;
  habitaciones: HabitacionConCables[];
}

export type AvanceReporte = Piso[];

// --- Pasillos (CCTV / WIFI) ---
export type CablePasillo = {
  id: number;
  numero_cable: string; // API devuelve strings tipo "ethernet-249" o "CCTV-253"
  nombre_cable: string;
  orientacion?: string;
  instalacion: boolean;
  fecha_instalacion: string | null;
  certificacion: boolean;
  fecha_certificacion: string | null;
  terminacion: boolean;
  fecha_terminacion: string | null;
  inspeccion: boolean;
  fecha_inspeccion: string | null;
  bloqueo?: string | null;
  observaciones?: string | null;
};

export type PasilloConCables = {
  orientacion: string;
  cables: CablePasillo[];
};

export type PisoPasillos = {
  label: string;
  piso?: number | null;
  pasillos: PasilloConCables[];
};


export type AvancePasillos = PisoPasillos[];

// --- Periféricos ---
export type Periferico = {
  id: number;
  nombre: string;
  descripcion: string;
  instalacion: boolean;
  fecha_instalacion: string | null;
  terminacion: boolean;
  fecha_terminacion: string | null;
  certificacion: boolean;
  fecha_certificacion: string | null;
  inspeccion: boolean;
  fecha_inspeccion: string | null;
  cable: number | null;
  cable_numero: string | null;
  cable_nombre: string | null;
  bloqueo?: string | null;
  observaciones?: string | null;
};

export type PerifericoSeguridad = Periferico;
export type PerifericoWifi = Periferico;
