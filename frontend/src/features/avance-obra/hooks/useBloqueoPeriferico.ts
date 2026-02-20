import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { patchPerifericoSeguridad, patchPerifericoWifi } from '../services/avanceService';
import type { PerifericoSeguridad, PerifericoWifi } from '../types/types';

interface UseBloqueoPerifericoProps {
  periferico: PerifericoSeguridad | PerifericoWifi | null | undefined;
  layer: 'CCTV' | 'WI-FI';
  updatePerifericoCache: (perifericoId: number, updates: {
    bloqueo?: string | null;
    observaciones?: string | null;
    instalacion?: boolean;
    fecha_instalacion?: string | null;
    certificacion?: boolean;
    fecha_certificacion?: string | null;
    terminacion?: boolean;
    fecha_terminacion?: string | null;
    inspeccion?: boolean;
    fecha_inspeccion?: string | null;
  }) => void;
  onChanges?: () => void; // Callback para notificar que hay cambios
  localOnly?: boolean; // Si es true, solo actualiza caché local, no API
}

export const useBloqueoPeriferico = ({ 
  periferico, 
  layer, 
  updatePerifericoCache, 
  onChanges, 
  localOnly = false 
}: UseBloqueoPerifericoProps) => {
  const queryClient = useQueryClient();

  // Estado de bloqueos
  const [bloqueo, setBloqueo] = useState<string | null>(null);
  const [bloqueoObs, setBloqueoObs] = useState<string>('');
  const [bloqueoEnabled, setBloqueoEnabled] = useState(false);
  const [savingBloqueo, setSavingBloqueo] = useState(false);

  // Sincronizar bloqueos cuando cambia el periférico (solo cuando cambia el ID o el bloqueo)
  useEffect(() => {
    if (periferico) {
      const bloqueoValue = periferico.bloqueo;
      // Solo actualizar si realmente cambió el bloqueo o el ID
      if (bloqueo !== bloqueoValue || bloqueoObs !== (periferico.observaciones || '')) {
        setBloqueo(bloqueoValue || null);
        setBloqueoObs(periferico.observaciones || '');
        // Siempre iniciar con el desplegable cerrado, independientemente de si hay bloqueo
        setBloqueoEnabled(false);
      }
    } else {
      setBloqueo(null);
      setBloqueoObs('');
      setBloqueoEnabled(false);
    }
  }, [periferico?.id, periferico?.bloqueo, periferico?.observaciones]); // Solo depender de campos específicos

  // Función para guardar bloqueo (local o API según localOnly)
  const guardarBloqueo = useCallback(async () => {
    if (!periferico) return;
    if (!bloqueoEnabled) return;
    if (!bloqueo) return;

    if (localOnly) {
      // Solo actualizar caché local
      updatePerifericoCache(periferico.id, {
        bloqueo: bloqueo,
        observaciones: bloqueoObs?.trim() ? bloqueoObs.trim() : null,
        instalacion: false, // El modelo limpia esto cuando hay bloqueo
        fecha_instalacion: null,
        certificacion: false,
        fecha_certificacion: null,
        terminacion: false,
        fecha_terminacion: null,
        inspeccion: false,
        fecha_inspeccion: null,
      });
      if (onChanges) onChanges();
      return;
    }

    try {
      setSavingBloqueo(true);
      const updated = layer === 'CCTV'
        ? await patchPerifericoSeguridad(periferico.id, {
            bloqueo: bloqueo,
            observaciones: bloqueoObs?.trim() ? bloqueoObs.trim() : null,
          })
        : await patchPerifericoWifi(periferico.id, {
            bloqueo: bloqueo,
            observaciones: bloqueoObs?.trim() ? bloqueoObs.trim() : null,
          });

      // Actualizar estado local
      setBloqueo(updated.bloqueo || null);
      setBloqueoObs(updated.observaciones || '');

      // Actualizar caché con todos los campos que vienen del backend
      // El modelo automáticamente limpia instalación y validaciones cuando hay bloqueo
      updatePerifericoCache(updated.id, {
        bloqueo: updated.bloqueo,
        observaciones: updated.observaciones,
        instalacion: updated.instalacion,
        fecha_instalacion: updated.fecha_instalacion,
        certificacion: updated.certificacion,
        fecha_certificacion: updated.fecha_certificacion,
        terminacion: updated.terminacion,
        fecha_terminacion: updated.fecha_terminacion,
        inspeccion: updated.inspeccion,
        fecha_inspeccion: updated.fecha_inspeccion,
      });

      // Invalidar estadísticas para actualizar en tiempo real
      queryClient.invalidateQueries({ queryKey: ['estadisticas-completas'] });
    } catch (e) {
      console.error('Error al guardar bloqueo de periférico:', e);
      alert('Could not save block');
    } finally {
      setSavingBloqueo(false);
    }
  }, [periferico, layer, bloqueoEnabled, bloqueo, bloqueoObs, updatePerifericoCache, queryClient, localOnly, onChanges]);

  // Función para eliminar bloqueo (local o API según localOnly)
  const eliminarBloqueo = useCallback(async () => {
    if (!periferico) return;
    if (savingBloqueo) return;

    const ok = window.confirm('Delete block from peripheral?');
    if (!ok) return;

    if (localOnly) {
      // Solo actualizar caché local
      setBloqueo(null);
      // No limpiar bloqueoObs, conservar el contenido de la última observación
      setBloqueoEnabled(false);
      
      updatePerifericoCache(periferico.id, {
        bloqueo: null,
        // No incluir observaciones para conservar el valor actual en el caché
      });
      if (onChanges) onChanges();
      return;
    }

    try {
      setSavingBloqueo(true);
      // Solo enviar bloqueo: null, conservar observaciones
      const updated = layer === 'CCTV'
        ? await patchPerifericoSeguridad(periferico.id, {
            bloqueo: null,
          })
        : await patchPerifericoWifi(periferico.id, {
            bloqueo: null,
          });

      // Actualizar estado local - mantener observaciones
      setBloqueo(null);
      // No limpiar bloqueoObs, conservar el contenido de la última observación
      setBloqueoEnabled(false);

      // Actualizar caché - solo actualizar bloqueo, mantener observaciones actuales
      updatePerifericoCache(updated.id, {
        bloqueo: null,
        // No incluir observaciones para conservar el valor actual en el caché
      });

      // Invalidar estadísticas para actualizar en tiempo real
      queryClient.invalidateQueries({ queryKey: ['estadisticas-completas'] });
    } catch (e) {
      console.error('Error al eliminar bloqueo de periférico:', e);
      alert('Could not delete block');
    } finally {
      setSavingBloqueo(false);
    }
  }, [periferico, layer, savingBloqueo, updatePerifericoCache, queryClient, localOnly, onChanges]);

  return {
    // Estado
    bloqueo,
    bloqueoObs,
    bloqueoEnabled,
    savingBloqueo,
    // Setters
    setBloqueo,
    setBloqueoObs,
    setBloqueoEnabled,
    // Funciones
    guardarBloqueo,
    eliminarBloqueo,
  };
};
