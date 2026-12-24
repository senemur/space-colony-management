'use client';

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  ILogger,
  LogLevel,
} from '@microsoft/signalr';
import { useQueryClient } from '@tanstack/react-query';
import { useActiveColony } from '@/features/colony/context/ColonyContext';

export type RealtimeConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface ColonyRealtimeNotification {
  colonyId: number;
  eventType: string;
  title: string;
  message: string;
  severity: 'info' | 'success' | 'warning' | 'error';
  sol?: number | null;
  invalidatedDomains: string[];
  timestampUtc: string;
}

interface RealtimeContextType {
  status: RealtimeConnectionStatus;
  activeGroup: string;
  recentEvents: ColonyRealtimeNotification[];
  unreadCount: number;
  markAllRead: () => void;
  clearEvents: () => void;
  reconnectNow: () => void;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

function getColonyHubUrl(): string {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5275/api';
  const serverBase = apiBase.replace(/\/api\/?$/i, '');
  return `${serverBase}/hubs/colony`;
}

const signalRLogger: ILogger = {
  log(logLevel: LogLevel, message: string) {
    if (logLevel < LogLevel.Warning) return;
    // Ignore benign teardown warnings during React StrictMode double-mount or page navigation
    if (
      message.includes('stopped during negotiation') ||
      message.includes('before stop() was called') ||
      message.includes('AbortError')
    ) {
      return;
    }
    if (logLevel >= LogLevel.Error) {
      console.warn('[SignalR]', message);
    }
  },
};

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const { activeColonyId } = useActiveColony();

  const [status, setStatus] = useState<RealtimeConnectionStatus>('connecting');
  const [recentEvents, setRecentEvents] = useState<ColonyRealtimeNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const connectionRef = useRef<HubConnection | null>(null);
  const activeColonyIdRef = useRef<number>(activeColonyId);
  const joinedColonyIdRef = useRef<number | null>(null);

  useEffect(() => {
    activeColonyIdRef.current = activeColonyId;
  }, [activeColonyId]);

  const invalidateDomains = useCallback(
    (colonyId: number, domains: string[]) => {
      const domainSet = new Set(domains.map((d) => d.toLowerCase()));
      const refreshAll = domainSet.size === 0;

      if (refreshAll || domainSet.has('colony')) {
        queryClient.invalidateQueries({ queryKey: ['colony', colonyId] });
        queryClient.invalidateQueries({ queryKey: ['colony'] });
      }
      if (refreshAll || domainSet.has('colonies')) {
        queryClient.invalidateQueries({ queryKey: ['colonies'] });
      }
      if (refreshAll || domainSet.has('analytics')) {
        queryClient.invalidateQueries({ queryKey: ['colony-analytics', colonyId] });
      }
      if (refreshAll || domainSet.has('buildings')) {
        queryClient.invalidateQueries({ queryKey: ['buildings', colonyId] });
      }
      if (refreshAll || domainSet.has('colonists')) {
        queryClient.invalidateQueries({ queryKey: ['colonists', colonyId] });
      }
      if (refreshAll || domainSet.has('events')) {
        queryClient.invalidateQueries({ queryKey: ['events', colonyId] });
      }
      if (refreshAll || domainSet.has('market')) {
        queryClient.invalidateQueries({ queryKey: ['earth-market', colonyId] });
      }
      if (refreshAll || domainSet.has('research')) {
        queryClient.invalidateQueries({ queryKey: ['research', 'tech-tree', colonyId] });
      }
      if (refreshAll || domainSet.has('exploration')) {
        queryClient.invalidateQueries({ queryKey: ['exploration', 'missions', colonyId] });
      }
      if (refreshAll || domainSet.has('scene')) {
        queryClient.invalidateQueries({ queryKey: ['colony-3d-state', colonyId] });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('scm-scene-refresh'));
        }
      }
    },
    [queryClient]
  );

  const joinGroupSafely = useCallback(async (conn: HubConnection, colonyId: number) => {
    if (conn.state !== HubConnectionState.Connected || colonyId <= 0) return;
    try {
      const prev = joinedColonyIdRef.current;
      if (prev && prev !== colonyId) {
        await conn.invoke('LeaveColonyGroup', prev);
      }
      await conn.invoke('JoinColonyGroup', colonyId);
      joinedColonyIdRef.current = colonyId;
    } catch {
      // Group sync will retry automatically on reconnect
    }
  }, []);

  const startConnection = useCallback(async (conn: HubConnection) => {
    if (conn.state !== HubConnectionState.Disconnected) return;
    setStatus('connecting');
    try {
      await conn.start();
      setStatus('connected');
      await joinGroupSafely(conn, activeColonyIdRef.current);
    } catch {
      setStatus('disconnected');
    }
  }, [joinGroupSafely]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let cancelled = false;
    let startPromise: Promise<void> | null = null;

    const connection = new HubConnectionBuilder()
      .withUrl(getColonyHubUrl())
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalRLogger)
      .build();

    connectionRef.current = connection;

    connection.on('ColonyUpdated', (payload: ColonyRealtimeNotification) => {
      if (cancelled || !payload) return;

      invalidateDomains(payload.colonyId, payload.invalidatedDomains ?? []);

      setRecentEvents((prev) => [payload, ...prev].slice(0, 15));
      setUnreadCount((count) => Math.min(99, count + 1));

      window.dispatchEvent(
        new CustomEvent('scm-realtime-update', { detail: payload })
      );

      // Avoid spamming toasts on routine Sol ticks; alert on crises, transfers, or milestones
      const isRoutineSolTick =
        payload.eventType === 'SolAdvanced' &&
        payload.severity !== 'warning' &&
        payload.severity !== 'error';

      if (!isRoutineSolTick && (payload.eventType === 'CrisisTriggered' || payload.eventType === 'ResourceTransfer')) {
        window.dispatchEvent(
          new CustomEvent('scm-toast', {
            detail: {
              type: payload.severity || 'info',
              title: payload.title,
              message: payload.message,
            },
          })
        );
      }
    });

    connection.onreconnecting(() => {
      if (!cancelled) setStatus('reconnecting');
    });

    connection.onreconnected(async () => {
      if (cancelled) return;
      setStatus('connected');
      joinedColonyIdRef.current = null;
      await joinGroupSafely(connection, activeColonyIdRef.current);
      invalidateDomains(activeColonyIdRef.current, []);
    });

    connection.onclose(() => {
      if (!cancelled) setStatus('disconnected');
      joinedColonyIdRef.current = null;
    });

    // Defer start slightly so React StrictMode's instant mount->unmount cycle
    // cancels before SignalR begins HTTP negotiation.
    const startTimer = window.setTimeout(() => {
      if (cancelled) return;
      startPromise = startConnection(connection);
    }, 50);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      connection.off('ColonyUpdated');

      const stopSafely = () => {
        if (connection.state !== HubConnectionState.Disconnected) {
          connection.stop().catch(() => {});
        }
      };

      if (startPromise) {
        startPromise.finally(stopSafely);
      } else {
        stopSafely();
      }

      if (connectionRef.current === connection) {
        connectionRef.current = null;
      }
      joinedColonyIdRef.current = null;
    };
  }, [invalidateDomains, joinGroupSafely, startConnection]);

  // Switch SignalR colony group when the user selects another colony
  useEffect(() => {
    const conn = connectionRef.current;
    if (conn && conn.state === HubConnectionState.Connected) {
      joinGroupSafely(conn, activeColonyId);
    }
  }, [activeColonyId, joinGroupSafely]);

  const markAllRead = useCallback(() => setUnreadCount(0), []);
  const clearEvents = useCallback(() => {
    setRecentEvents([]);
    setUnreadCount(0);
  }, []);

  const reconnectNow = useCallback(() => {
    const conn = connectionRef.current;
    if (conn && conn.state === HubConnectionState.Disconnected) {
      startConnection(conn);
    }
  }, [startConnection]);

  return (
    <RealtimeContext.Provider
      value={{
        status,
        activeGroup: `colony-${activeColonyId}`,
        recentEvents,
        unreadCount,
        markAllRead,
        clearEvents,
        reconnectNow,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) {
    throw new Error('useRealtime must be used within a RealtimeProvider');
  }
  return ctx;
}
