import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './useAuth';
import toast from 'react-hot-toast';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const useSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const { token, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && token) {
      // Initialize socket connection
      socketRef.current = io(API_BASE_URL, {
        auth: {
          token,
        },
      });

      const socket = socketRef.current;

      // Connection events
      socket.on('connect', () => {
        console.log('Connected to server');
      });

      socket.on('disconnect', () => {
        console.log('Disconnected from server');
      });

      // Message events
      socket.on('new-message', (message) => {
        toast.success(`New message from ${message.fromUser.name}`);
      });

      socket.on('new-club-message', (message) => {
        toast.success(`New message in club chat`);
      });

      // Event RSVP updates
      socket.on('rsvp-update', (data) => {
        toast.success(`${data.userName} ${data.action === 'register' ? 'registered for' : 'cancelled'} an event`);
      });

      // Campus feed updates
      socket.on('campus-feed-update', (data) => {
        if (data.type === 'new-post') {
          toast.success(`New post: ${data.data.title}`);
        }
      });

      // Elective vote updates
      socket.on('elective-vote-update', (data) => {
        toast.success(`${data.voter} voted on ${data.electiveId}`);
      });

      // Notifications
      socket.on('new-notification', (notification) => {
        toast.success('You have a new notification');
      });

      // Error handling
      socket.on('message-error', (error) => {
        toast.error(error.error);
      });

      socket.on('rsvp-error', (error) => {
        toast.error(error.error);
      });

      socket.on('notification-error', (error) => {
        toast.error(error.error);
      });

      return () => {
        socket.disconnect();
      };
    }
  }, [isAuthenticated, token]);

  const sendMessage = (data: { toUserId?: string; clubId?: string; content: string }) => {
    if (socketRef.current) {
      socketRef.current.emit('send-message', data);
    }
  };

  const joinClub = (clubId: string) => {
    if (socketRef.current) {
      socketRef.current.emit('join-club', clubId);
    }
  };

  const leaveClub = (clubId: string) => {
    if (socketRef.current) {
      socketRef.current.emit('leave-club', clubId);
    }
  };

  const updateEventRSVP = (eventId: string, action: 'register' | 'cancel') => {
    if (socketRef.current) {
      socketRef.current.emit('event-rsvp', { eventId, action });
    }
  };

  const voteOnElective = (electiveId: string, vote: string, tip?: string) => {
    if (socketRef.current) {
      socketRef.current.emit('elective-vote', { electiveId, vote, tip });
    }
  };

  const markNotificationRead = (notificationId: string) => {
    if (socketRef.current) {
      socketRef.current.emit('mark-notification-read', notificationId);
    }
  };

  return {
    socket: socketRef.current,
    sendMessage,
    joinClub,
    leaveClub,
    updateEventRSVP,
    voteOnElective,
    markNotificationRead,
  };
};
