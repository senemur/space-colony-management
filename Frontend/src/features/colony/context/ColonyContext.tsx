'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ColonyOverview, ColonyZone } from '../types';
import { COLONY_ZONES, useColonyById, useColonies, useNextSol } from '../api/colonyApi';

export type SimSpeed = 'paused' | '1x' | '2x';

interface ColonyContextType {
  activeColonyId: number;
  setActiveColonyId: (id: number) => void;
  activeColony: ColonyOverview | undefined;
  activeZone: ColonyZone;
  allZones: ColonyZone[];
  allColonies: ColonyOverview[] | undefined;
  isLoading: boolean;
  refetch: () => void;
  simSpeed: SimSpeed;
  setSimSpeed: (speed: SimSpeed) => void;
  advanceSolNow: () => void;
  isAdvancingSol: boolean;
}

const ColonyContext = createContext<ColonyContextType | undefined>(undefined);

const STORAGE_KEY = 'scm_active_colony_id';
const SPEED_STORAGE_KEY = 'scm_sim_speed';

export function ColonyProvider({ children }: { children: React.ReactNode }) {
  const [activeColonyId, setActiveColonyIdState] = useState<number>(1);
  const [simSpeed, setSimSpeedState] = useState<SimSpeed>('paused');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed > 0) {
        setActiveColonyIdState(parsed);
      }
    }
    const savedSpeed = localStorage.getItem(SPEED_STORAGE_KEY);
    if (savedSpeed === 'paused' || savedSpeed === '1x' || savedSpeed === '2x') {
      setSimSpeedState(savedSpeed);
    }
  }, []);

  const setActiveColonyId = (id: number) => {
    setActiveColonyIdState(id);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, String(id));
    }
  };

  const setSimSpeed = (speed: SimSpeed) => {
    setSimSpeedState(speed);
    if (typeof window !== 'undefined') {
      localStorage.setItem(SPEED_STORAGE_KEY, speed);
    }
  };

  const { data: allColonies, refetch: refetchAll } = useColonies();
  const { data: activeColony, isLoading, refetch: refetchActive } = useColonyById(activeColonyId);
  const nextSolMutation = useNextSol(activeColonyId);

  const advanceSolNow = useCallback(() => {
    if (nextSolMutation.isPending) return;
    nextSolMutation.mutate(undefined, {
      onSuccess: () => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('scm-scene-refresh'));
        }
      },
    });
  }, [nextSolMutation]);

  // Automatic Sol Simulation Clock (1x = every 15s, 2x = every 7s)
  useEffect(() => {
    if (simSpeed === 'paused') return;
    const intervalMs = simSpeed === '2x' ? 7000 : 15000;
    const timer = setInterval(() => {
      advanceSolNow();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [simSpeed, activeColonyId, advanceSolNow]);

  const refetch = () => {
    refetchAll();
    refetchActive();
  };

  const activeZone =
    COLONY_ZONES.find((z) => z.id === activeColonyId) ?? COLONY_ZONES[0];

  return (
    <ColonyContext.Provider
      value={{
        activeColonyId,
        setActiveColonyId,
        activeColony,
        activeZone,
        allZones: COLONY_ZONES,
        allColonies,
        isLoading,
        refetch,
        simSpeed,
        setSimSpeed,
        advanceSolNow,
        isAdvancingSol: nextSolMutation.isPending,
      }}
    >
      {children}
    </ColonyContext.Provider>
  );
}

export function useActiveColony() {
  const context = useContext(ColonyContext);
  if (!context) {
    throw new Error('useActiveColony must be used within a ColonyProvider');
  }
  return context;
}
