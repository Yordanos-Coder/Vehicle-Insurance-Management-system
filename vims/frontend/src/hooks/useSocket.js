import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './useAuth';

export const useSocket = () => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (user) {

      socketRef.current = io(process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000', {
        withCredentials: true,
        transports: ['websocket', 'polling']
      });

      const socket = socketRef.current;
      socket.on('connect', () => {
        console.log('Connected to server');
        setIsConnected(true);
        socket.emit('join_user_room', user.id);
      });

      socket.on('disconnect', () => {
        console.log('Disconnected from server');
        setIsConnected(false);
      });
      socket.on('new_notification', (notification) => {
        console.log('New notification received:', notification);
        setNotifications(prev => [notification, ...prev]);
        if (Notification.permission === 'granted') {
          new Notification(notification.title, {
            body: notification.message,
            icon: '/icons/vims-icon-192.png',
            tag: notification.type
          });
        }
      });
      socket.on('policy_updated', (data) => {
        console.log('Policy updated:', data);

      });

      socket.on('claim_status_changed', (data) => {
        console.log('Claim status changed:', data);

      });

      socket.on('payment_status_changed', (data) => {
        console.log('Payment status changed:', data);

      });
      return () => {
        socket.disconnect();
      };
    }
  }, [user]);
  const emitEvent = (eventName, data) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit(eventName, data);
    }
  };

  const subscribeToEvent = (eventName, callback) => {
    if (socketRef.current) {
      socketRef.current.on(eventName, callback);
      return () => {
        socketRef.current.off(eventName, callback);
      };
    }
  };

  return {
    socket: socketRef.current,
    isConnected,
    notifications,
    emitEvent,
    subscribeToEvent,
    clearNotifications: () => setNotifications([])
  };
};
