import { useEffect, useRef } from 'react';
import { getSocket } from '@/lib/socket';
import type { Socket } from 'socket.io-client';

type SocketEvent = string;
type SocketCallback = (...args: unknown[]) => void;

interface SocketEventHandler {
  name: SocketEvent;
  handler: SocketCallback;
}

/**
 * Listen to a single Socket.IO event.
 *
 * Automatically removes the listener when:
 * - The component unmounts.
 * - The event name changes.
 *
 * Example:
 *
 * useSocket('order:new', (data) => {
 *   console.log('New order:', data);
 * });
 */
export function useSocket(
  eventName: SocketEvent,
  callback: SocketCallback,
): void {
  const savedCallback = useRef<SocketCallback>(callback);

  // Keep the latest callback without re-registering the listener.
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    const socket: Socket = getSocket();

    const handler = (...args: unknown[]) => {
      savedCallback.current(...args);
    };

    socket.on(eventName, handler);

    return () => {
      socket.off(eventName, handler);
    };
  }, [eventName]);
}

/**
 * Listen to multiple Socket.IO events.
 *
 * Useful for:
 * - Kitchen dashboard
 * - Manager dashboard
 * - Order monitoring
 */
export function useSocketMultiple(
  events: SocketEventHandler[],
): void {
  const savedEvents = useRef(events);

  useEffect(() => {
    savedEvents.current = events;
  }, [events]);

  useEffect(() => {
    const socket: Socket = getSocket();

    const handlers = savedEvents.current.map(({ name, handler }) => {
      const wrappedHandler = (...args: unknown[]) => {
        handler(...args);
      };

      socket.on(name, wrappedHandler);

      return {
        name,
        handler: wrappedHandler,
      };
    });

    return () => {
      handlers.forEach(({ name, handler }) => {
        socket.off(name, handler);
      });
    };
  }, []);
}