import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosClient } from '@/shared/api/axiosClient';
import { ColonyStats } from '@/features/colony/types';

export interface EventChoiceDto {
  choiceId: 'A' | 'B' | string;
  label: string;
  description: string;
  costBadge: string;
  outcomeBadge: string;
  isRisky: boolean;
}

export interface ColonyEvent {
  id: number;
  colonyId: number;
  sol: number;
  time: string;
  type: number;
  typeName: 'Info' | 'Success' | 'Warning' | 'Critical';
  title: string;
  message: string;
  effectType: number;
  effectTypeName: string;
  effectValue: number;
  durationInSols: number;
  remainingSols: number;
  isActive: boolean;
  requiresDecision?: boolean;
  choices?: EventChoiceDto[];
}

export interface ResolveEventChoiceResponse {
  success: boolean;
  eventId: number;
  choiceId: string;
  choiceLabel: string;
  outcomeMessage: string;
  stats: ColonyStats;
}

export const fetchEvents = async (colonyId: number = 1): Promise<ColonyEvent[]> => {
  try {
    const res = await axiosClient.get<ColonyEvent[]>(`/Events/colony/${colonyId}`);
    return res.data;
  } catch (err) {
    console.error('Failed to fetch events from backend:', err);
    return [];
  }
};

export const useEvents = (colonyId: number = 1) => {
  return useQuery({
    queryKey: ['events', colonyId],
    queryFn: () => fetchEvents(colonyId),
    refetchInterval: 5000,
  });
};

export const resolveEventChoice = async (
  eventId: number,
  choiceId: string
): Promise<ResolveEventChoiceResponse> => {
  const res = await axiosClient.post<ResolveEventChoiceResponse>(`/Events/${eventId}/resolve`, {
    eventId,
    choiceId,
  });
  return res.data;
};

export const useResolveEventChoice = (colonyId: number = 1) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, choiceId }: { eventId: number; choiceId: string }) =>
      resolveEventChoice(eventId, choiceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events', colonyId] });
      queryClient.invalidateQueries({ queryKey: ['colony'] });
      queryClient.invalidateQueries({ queryKey: ['colonies'] });
      queryClient.invalidateQueries({ queryKey: ['colonists'] });
      queryClient.invalidateQueries({ queryKey: ['colony-3d-state'] });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('scm-scene-refresh'));
      }
    },
  });
};

export const triggerCrisisEvent = async (colonyId: number = 1): Promise<ColonyEvent> => {
  const res = await axiosClient.post<ColonyEvent>(`/Events/colony/${colonyId}/trigger-crisis`);
  return res.data;
};

export const useTriggerCrisisEvent = (colonyId: number = 1) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => triggerCrisisEvent(colonyId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events', colonyId] });
      queryClient.invalidateQueries({ queryKey: ['colony-3d-state'] });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('scm-scene-refresh'));
      }
    },
  });
};
