import { socketService } from '../services/socket.service';

export const initSocket = () => socketService.connect();
export const getSocket = () => socketService.getSocket();
export const disconnectSocket = () => socketService.disconnect();
export const emit = (event: string, data: any) => socketService.getSocket()?.emit(event, data);
export const on = (event: string, callback: (...args: any[]) => void) => socketService.getSocket()?.on(event, callback);
export const off = (event: string, callback?: (...args: any[]) => void) => socketService.getSocket()?.off(event, callback);
