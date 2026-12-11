import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { API_BASE_URL } from '@/services/api';

type RealtimeEventHandler = (data: any) => void;

interface RealtimeContextType {
  isConnected: boolean;
  lastEventTime: Date | null;
  subscribe: (event: string, handler: RealtimeEventHandler) => () => void;
  broadcastLocal: (event: string, data: any) => void;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

export const RealtimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, updateUser, isAuthenticated } = useAuth();
  const { info, success } = useToast();
  const [isConnected, setIsConnected] = useState(false);
  const [lastEventTime, setLastEventTime] = useState<Date | null>(null);

  const handlersRef = useRef<Map<string, Set<RealtimeEventHandler>>>(new Map());
  const eventSourceRef = useRef<EventSource | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  const rawCompanyId = (user as any)?.companyId;
  const currentCompanyId =
    typeof rawCompanyId === 'string'
      ? rawCompanyId
      : rawCompanyId?._id
      ? String(rawCompanyId._id)
      : null;

  const tenantContextRef = useRef<{
    isAuthenticated: boolean;
    companyId: string | null;
    role: string | null;
  }>({
    isAuthenticated,
    companyId: currentCompanyId,
    role: user?.role || null,
  });

  useEffect(() => {
    tenantContextRef.current = {
      isAuthenticated,
      companyId: currentCompanyId,
      role: user?.role || null,
    };
  }, [isAuthenticated, currentCompanyId, user?.role]);

  // Subscribe to real-time events
  const subscribe = useCallback((event: string, handler: RealtimeEventHandler) => {
    if (!handlersRef.current.has(event)) {
      handlersRef.current.set(event, new Set());
    }
    handlersRef.current.get(event)!.add(handler);

    return () => {
      handlersRef.current.get(event)?.delete(handler);
    };
  }, []);

  // Broadcast event locally (to current tab and cross-tab via BroadcastChannel)
  const broadcastLocal = useCallback((event: string, data: any) => {
    setLastEventTime(new Date());
    // Trigger local subscribers
    const handlers = handlersRef.current.get(event);
    if (handlers) {
      handlers.forEach((h) => {
        try {
          h(data);
        } catch (e) {
          console.error(`Error in local handler for ${event}`, e);
        }
      });
    }

    // Trigger wildcard subscribers
    const allHandlers = handlersRef.current.get('*');
    if (allHandlers) {
      allHandlers.forEach((h) => {
        try {
          h({ event, data });
        } catch (e) {}
      });
    }

    // Broadcast cross-tab scoped to the sender's tenant
    try {
      broadcastChannelRef.current?.postMessage({
        event,
        data,
        companyId: tenantContextRef.current.companyId,
        timestamp: Date.now(),
      });
    } catch (_) {}
  }, []);

  // Initialize Cross-Tab BroadcastChannel
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const channel = new BroadcastChannel('hrms_realtime_sync');
        broadcastChannelRef.current = channel;

        channel.onmessage = (e) => {
          const { event, data, companyId: incomingCompanyId } = e.data || {};
          const { isAuthenticated: authed, companyId: activeCompanyId, role } =
            tenantContextRef.current;

          if (!authed) return;
          if (role !== 'super_admin') {
            if (!activeCompanyId || !incomingCompanyId || incomingCompanyId !== activeCompanyId) {
              return;
            }
          }

          if (event) {
            setLastEventTime(new Date());
            const handlers = handlersRef.current.get(event);
            if (handlers) {
              handlers.forEach((h) => {
                try {
                  h(data);
                } catch (err) {}
              });
            }
          }
        };

        return () => {
          channel.close();
        };
      }
    } catch (e) {
      console.warn('BroadcastChannel not supported', e);
    }
  }, []);

  // Initialize SSE (Server-Sent Events) Stream
  useEffect(() => {
    if (!isAuthenticated) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      setIsConnected(false);
      return;
    }

    const token = sessionStorage.getItem('accessToken') || localStorage.getItem('accessToken') || '';
    if (!token) return;

    let retryTimeout: any = null;
    let es: EventSource | null = null;

    const connectSSE = () => {
      try {
        const streamUrl = `${API_BASE_URL}/realtime/stream?token=${encodeURIComponent(token)}`;
        es = new EventSource(streamUrl);
        eventSourceRef.current = es;

        es.onopen = () => {
          setIsConnected(true);
        };

        es.onerror = () => {
          setIsConnected(false);
          es?.close();
          // Retry connection after 5 seconds
          retryTimeout = setTimeout(connectSSE, 5000);
        };

        // Listen for standard SSE events
        const eventNames = [
          'connected',
          'employee:updated',
          'document:uploaded',
          'document:verified',
          'document:deleted'
        ];

        eventNames.forEach((eventName) => {
          es?.addEventListener(eventName, (eventMessage: MessageEvent) => {
            try {
              const parsed = JSON.parse(eventMessage.data);
              const payload = parsed.data !== undefined ? parsed.data : parsed;
              setLastEventTime(new Date());

              // If employee:updated touches current logged-in user, auto-update AuthContext
              if (eventName === 'employee:updated' && payload) {
                const updatedId = payload.id || payload._id;
                const currentUserId = user?.id || user?._id;
                if (updatedId && currentUserId && String(updatedId) === String(currentUserId)) {
                  updateUser(payload);
                }
              }

              // Notify subscribers
              const handlers = handlersRef.current.get(eventName);
              if (handlers) {
                handlers.forEach((h) => {
                  try {
                    h(payload);
                  } catch (e) {
                    console.error(`Error in SSE handler for ${eventName}`, e);
                  }
                });
              }

              // Notify wildcard subscribers
              const wildcard = handlersRef.current.get('*');
              if (wildcard) {
                wildcard.forEach((h) => {
                  try {
                    h({ event: eventName, data: payload });
                  } catch (e) {}
                });
              }
            } catch (err) {
              console.warn('Failed to parse SSE payload', err);
            }
          });
        });
      } catch (err) {
        console.warn('Failed to initialize SSE', err);
        setIsConnected(false);
      }
    };

    connectSSE();

    return () => {
      if (retryTimeout) clearTimeout(retryTimeout);
      if (es) {
        es.close();
      }
      setIsConnected(false);
    };
  }, [isAuthenticated, user?.id, currentCompanyId, updateUser]);

  return (
    <RealtimeContext.Provider
      value={{
        isConnected,
        lastEventTime,
        subscribe,
        broadcastLocal,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
};

export const useRealtime = (): RealtimeContextType => {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtime must be used within a RealtimeProvider');
  }
  return context;
};

/**
 * Convenience hook to listen for specific real-time events with auto-cleanup
 */
export const useRealtimeListener = (event: string, handler: RealtimeEventHandler) => {
  const { subscribe } = useRealtime();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const unsubscribe = subscribe(event, (data) => {
      handlerRef.current(data);
    });
    return unsubscribe;
  }, [event, subscribe]);
};
