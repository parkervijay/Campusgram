import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get all events
router.get('/', async (req, res, next) => {
  try {
    const { page = '1', limit = '10', upcoming = 'true' } = req.query;
    
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const take = parseInt(limit as string);

    const where: any = {
      isPublished: true
    };

    if (upcoming === 'true') {
      where.dateTime = {
        gte: new Date()
      };
    }

    const events = await prisma.event.findMany({
      where,
      include: {
        organizerClub: {
          select: {
            name: true,
            description: true
          }
        },
        organizer: {
          select: {
            name: true,
            email: true
          }
        },
        registrations: {
          where: {
            status: 'REGISTERED'
          },
          select: {
            id: true
          }
        }
      },
      orderBy: {
        dateTime: 'asc'
      },
      skip,
      take
    });

    const eventsWithStats = events.map(event => ({
      ...event,
      registeredCount: event.registrations.length,
      isFull: event.capacity ? event.registrations.length >= event.capacity : false
    }));

    res.json(eventsWithStats);
  } catch (error) {
    next(error);
  }
});

// Get event by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        organizerClub: {
          select: {
            name: true,
            description: true
          }
        },
        organizer: {
          select: {
            name: true,
            email: true
          }
        },
        registrations: {
          where: {
            status: 'REGISTERED'
          },
          include: {
            user: {
              select: {
                name: true,
                email: true,
                branch: true,
                year: true
              }
            }
          }
        }
      }
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const eventWithStats = {
      ...event,
      registeredCount: event.registrations.length,
      isFull: event.capacity ? event.registrations.length >= event.capacity : false
    };

    res.json(eventWithStats);
  } catch (error) {
    next(error);
  }
});

// Create event
router.post('/', authenticateToken, requireRole(['ADMIN', 'CLUB_ADMIN']), async (req: AuthRequest, res, next) => {
  try {
    const eventSchema = z.object({
      title: z.string().min(2).max(100),
      description: z.string().optional(),
      organizerClubId: z.string().optional(),
      dateTime: z.string().datetime(),
      location: z.string().optional(),
      capacity: z.number().int().positive().optional(),
      registrationLink: z.string().url().optional(),
      isEphemeral: z.boolean().optional()
    });

    const data = eventSchema.parse(req.body);
    const userId = req.user!.id;

    // If organizerClubId is provided, verify user is admin of that club
    if (data.organizerClubId) {
      const club = await prisma.club.findUnique({
        where: { id: data.organizerClubId }
      });

      if (!club || club.clubAdminId !== userId) {
        return res.status(403).json({ error: 'Not authorized to create events for this club' });
      }
    }

    const event = await prisma.event.create({
      data: {
        ...data,
        organizerUserId: userId,
        dateTime: new Date(data.dateTime)
      },
      include: {
        organizerClub: true,
        organizer: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
});

// Register for event
router.post('/:id/register', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // Check if event exists and is published
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        registrations: {
          where: {
            status: 'REGISTERED'
          }
        }
      }
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (!event.isPublished) {
      return res.status(400).json({ error: 'Event is not published' });
    }

    // Check if event is full
    if (event.capacity && event.registrations.length >= event.capacity) {
      return res.status(400).json({ error: 'Event is full' });
    }

    // Check if user already registered
    const existingRegistration = await prisma.registration.findUnique({
      where: {
        eventId_userId: {
          eventId: id,
          userId
        }
      }
    });

    if (existingRegistration) {
      if (existingRegistration.status === 'REGISTERED') {
        return res.status(400).json({ error: 'Already registered for this event' });
      } else {
        // Re-register if previously cancelled
        const updatedRegistration = await prisma.registration.update({
          where: {
            eventId_userId: {
              eventId: id,
              userId
            }
          },
          data: {
            status: 'REGISTERED'
          }
        });

        return res.json(updatedRegistration);
      }
    }

    // Create new registration
    const registration = await prisma.registration.create({
      data: {
        eventId: id,
        userId,
        status: 'REGISTERED'
      }
    });

    res.status(201).json(registration);
  } catch (error) {
    next(error);
  }
});

// Cancel registration
router.delete('/:id/register', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const registration = await prisma.registration.findUnique({
      where: {
        eventId_userId: {
          eventId: id,
          userId
        }
      }
    });

    if (!registration) {
      return res.status(404).json({ error: 'Registration not found' });
    }

    const updatedRegistration = await prisma.registration.update({
      where: {
        eventId_userId: {
          eventId: id,
          userId
        }
      },
      data: {
        status: 'CANCELLED'
      }
    });

    res.json(updatedRegistration);
  } catch (error) {
    next(error);
  }
});

// Get event attendees (organizer only)
router.get('/:id/attendees', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        organizer: true,
        organizerClub: true
      }
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Check if user is organizer or admin
    const isOrganizer = event.organizerUserId === userId || 
                       (event.organizerClubId && event.organizerClub?.clubAdminId === userId) ||
                       req.user!.role === 'ADMIN';

    if (!isOrganizer) {
      return res.status(403).json({ error: 'Not authorized to view attendees' });
    }

    const attendees = await prisma.registration.findMany({
      where: {
        eventId: id,
        status: 'REGISTERED'
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            branch: true,
            year: true,
            cgpa: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    res.json(attendees);
  } catch (error) {
    next(error);
  }
});

// Get trending events
router.get('/trending', async (req, res, next) => {
  try {
    const events = await prisma.event.findMany({
      where: {
        isPublished: true,
        dateTime: {
          gte: new Date()
        }
      },
      include: {
        organizerClub: {
          select: {
            name: true
          }
        },
        registrations: {
          where: {
            status: 'REGISTERED'
          }
        }
      },
      orderBy: {
        registrations: {
          _count: 'desc'
        }
      },
      take: 5
    });

    const trendingEvents = events.map(event => ({
      ...event,
      registeredCount: event.registrations.length
    }));

    res.json(trendingEvents);
  } catch (error) {
    next(error);
  }
});

export default router;
