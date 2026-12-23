import { useEffect, useRef } from 'react';
import { connectSocket, getSocket, isDuplicateSocketEvent } from '@/lib/socket';
import { useAuthStore } from '@/stores/authStore';
import type { Socket } from 'socket.io-client';

type SocketEvent = string;
type SocketCallback = (...args: unknown[]) => void;

interface SocketEventHandler {
  name: SocketEvent;
  handler: SocketCallback;
}

function ensureSocketConnected(): Socket {
  const socket = getSocket();
  const token = useAuthStore.getState().tokens?.accessToken;
  if (token && !socket.connected) {
    connectSocket(token);
  }
  return socket;
}

export function useSocket(
  eventName: SocketEvent,
  callback: SocketCallback,
): void {
  const savedCallback = useRef<SocketCallback>(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    const socket = ensureSocketConnected();

    const handler = (...args: unknown[]) => {
      if (isDuplicateSocketEvent(args[0])) return;
      savedCallback.current(...args);
    };

    socket.on(eventName, handler);

    return () => {
      socket.off(eventName, handler);
    };
  }, [eventName]);
}

export function useSocketMultiple(
  events: SocketEventHandler[],
): void {
  const savedEvents = useRef(events);

  useEffect(() => {
    savedEvents.current = events;
  }, [events]);

  const eventKey = events.map((e) => e.name).join('|');

  useEffect(() => {
    const socket = ensureSocketConnected();

    const handlers = savedEvents.current.map(({ name }, idx) => {
      const wrappedHandler = (...args: unknown[]) => {
        if (name !== 'connect' && name !== 'reconnect' && isDuplicateSocketEvent(args[0])) {
          return;
        }
        savedEvents.current[idx]?.handler(...args);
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
  }, [eventKey]);
}