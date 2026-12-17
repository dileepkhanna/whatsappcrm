import { useEffect } from 'react';
import { socketService } from '../services/socket.service';

export const useSocket = () => {
  useEffect(() => {
    socketService.connect();

    return () => {
      // Keep connection alive across unmounts
    };
  }, []);

  const emit = (event: string, data: any) => {
    socketService.getSocket()?.emit(event, data);
  };

  const listen = (event: string, callback: (...args: any[]) => void) => {
    socketService.getSocket()?.on(event, callback);

    return () => {
      socketService.getSocket()?.off(event, callback);
    };
  };

  return { emit, listen };
};
