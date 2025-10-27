import { Server, Socket } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

interface AuthenticatedSocket extends Socket {
  userId?: string;
  user?: any;
}

export const setupSocketHandlers = (io: Server) => {
  // Authentication middleware for socket connections
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
      
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, name: true, email: true, role: true }
      });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user.id;
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`User ${socket.user?.name} connected`);

    // Join user to their personal room
    socket.join(`user:${socket.userId}`);

    // Handle joining club rooms
    socket.on('join-club', async (clubId: string) => {
      try {
        // Verify user is member of the club
        const membership = await prisma.clubMember.findUnique({
          where: {
            clubId_userId: {
              clubId,
              userId: socket.userId!
            }
          }
        });

        if (membership && membership.status === 'APPROVED') {
          socket.join(`club:${clubId}`);
          socket.emit('joined-club', { clubId, success: true });
        } else {
          socket.emit('joined-club', { clubId, success: false, error: 'Not a member' });
        }
      } catch (error) {
        socket.emit('joined-club', { clubId, success: false, error: 'Failed to join club' });
      }
    });

    // Handle leaving club rooms
    socket.on('leave-club', (clubId: string) => {
      socket.leave(`club:${clubId}`);
      socket.emit('left-club', { clubId });
    });

    // Handle sending messages
    socket.on('send-message', async (data: { toUserId?: string, clubId?: string, content: string }) => {
      try {
        const { toUserId, clubId, content } = data;

        if (!content.trim()) {
          socket.emit('message-error', { error: 'Message content required' });
          return;
        }

        // Create message in database
        const message = await prisma.message.create({
          data: {
            fromUserId: socket.userId!,
            toUserId,
            roomId: clubId,
            content: content.trim()
          },
          include: {
            fromUser: {
              select: {
                name: true,
                email: true
              }
            }
          }
        });

        // Send to appropriate recipients
        if (toUserId) {
          // Direct message
          io.to(`user:${toUserId}`).emit('new-message', message);
          socket.emit('message-sent', message);
        } else if (clubId) {
          // Club message
          io.to(`club:${clubId}`).emit('new-club-message', message);
        }
      } catch (error) {
        socket.emit('message-error', { error: 'Failed to send message' });
      }
    });

    // Handle event RSVP updates
    socket.on('event-rsvp', async (data: { eventId: string, action: 'register' | 'cancel' }) => {
      try {
        const { eventId, action } = data;

        if (action === 'register') {
          await prisma.registration.upsert({
            where: {
              eventId_userId: {
                eventId,
                userId: socket.userId!
              }
            },
            update: {
              status: 'REGISTERED'
            },
            create: {
              eventId,
              userId: socket.userId!,
              status: 'REGISTERED'
            }
          });
        } else {
          await prisma.registration.updateMany({
            where: {
              eventId,
              userId: socket.userId!
            },
            data: {
              status: 'CANCELLED'
            }
          });
        }

        // Notify event organizers
        const event = await prisma.event.findUnique({
          where: { id: eventId },
          include: {
            organizer: true,
            organizerClub: true
          }
        });

        if (event) {
          const organizerId = event.organizerUserId || event.organizerClub?.clubAdminId;
          if (organizerId) {
            io.to(`user:${organizerId}`).emit('rsvp-update', {
              eventId,
              userId: socket.userId,
              action,
              userName: socket.user?.name
            });
          }
        }

        socket.emit('rsvp-success', { eventId, action });
      } catch (error) {
        socket.emit('rsvp-error', { error: 'Failed to update RSVP' });
      }
    });

    // Handle campus feed updates
    socket.on('new-post', (data: { title: string, content?: string, clubId?: string }) => {
      // Broadcast to all connected users
      io.emit('campus-feed-update', {
        type: 'new-post',
        data: {
          ...data,
          author: socket.user?.name,
          timestamp: new Date()
        }
      });
    });

    // Handle elective vote updates
    socket.on('elective-vote', (data: { electiveId: string, vote: string, tip?: string }) => {
      // Broadcast to all users viewing electives
      io.emit('elective-vote-update', {
        electiveId: data.electiveId,
        vote: data.vote,
        tip: data.tip,
        voter: socket.user?.name,
        timestamp: new Date()
      });
    });

    // Handle notifications
    socket.on('mark-notification-read', async (notificationId: string) => {
      try {
        await prisma.notification.update({
          where: { id: notificationId },
          data: { read: true }
        });
        socket.emit('notification-read', { notificationId });
      } catch (error) {
        socket.emit('notification-error', { error: 'Failed to mark notification as read' });
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User ${socket.user?.name} disconnected`);
    });
  });

  // Helper function to send notifications
  export const sendNotification = async (userId: string, type: string, payload: any) => {
    try {
      const notification = await prisma.notification.create({
        data: {
          userId,
          type,
          payload
        }
      });

      io.to(`user:${userId}`).emit('new-notification', notification);
      return notification;
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  };

  // Helper function to broadcast to club members
  export const broadcastToClub = async (clubId: string, event: string, data: any) => {
    const members = await prisma.clubMember.findMany({
      where: {
        clubId,
        status: 'APPROVED'
      },
      select: {
        userId: true
      }
    });

    members.forEach(member => {
      io.to(`user:${member.userId}`).emit(event, data);
    });
  };
};
