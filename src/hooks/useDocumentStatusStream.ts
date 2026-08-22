import { useEffect, useCallback, useRef } from 'react';
import {useAuth} from "../store/auth.ts";
import {api} from "../api/api.ts";

interface StatusUpdate {
    documentId: string;
    status: string;
    progress: number;
}

export const useDocumentStatusStream = (
    onStatusUpdate: (update: StatusUpdate) => void
) => {
    const { accessToken } = useAuth();
    const eventSourceRef = useRef<EventSource | null>(null);
    const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const connect = useCallback(() => {
        if (!accessToken || eventSourceRef.current) return;

        const url = `${api.defaults.baseURL}/v1/documents/stream/status?token=${accessToken}`;
        const eventSource = new EventSource(url);

        eventSource.onopen = () => {
            console.log('Document status SSE connected');
        };

        eventSource.addEventListener('status', (event) => {
            try {
                const data = JSON.parse(event.data);
                const update = JSON.parse(data.Content || data.content || '{}');
                onStatusUpdate(update);
            } catch (e) {
                console.error('Failed to parse status update:', e);
            }
        });

        eventSource.onerror = (error) => {
            console.error('Document status SSE error:', error);
            eventSource.close();
            eventSourceRef.current = null;
            // Reconnect after 3 seconds
            // eslint-disable-next-line react-hooks/immutability
            reconnectTimerRef.current = setTimeout(connect, 3000);
        };

        eventSourceRef.current = eventSource;
    }, [accessToken, onStatusUpdate]);

    const disconnect = useCallback(() => {
        // Cancel a pending retry too, otherwise it resurrects the stream after
        // unmount and leaks an EventSource nobody can close.
        if (reconnectTimerRef.current) {
            clearTimeout(reconnectTimerRef.current);
            reconnectTimerRef.current = null;
        }
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }
    }, []);

    useEffect(() => {
        connect();
        return disconnect;
    }, [connect, disconnect]);

    return { connect, disconnect };
};
