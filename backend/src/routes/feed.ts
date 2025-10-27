import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get campus feed (aggregated posts + events)
router.get('/', async (req, res, next) => {
  try {
    const { page = '1', limit = '20' } = req.query;
    
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const take = parseInt(limit as string);

    // Get events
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
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: Math.floor(take / 2)
    });

    // Get campus posts (non-ephemeral)
    const posts = await prisma.campusPost.findMany({
      where: {
        isEphemeral: false,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } }
        ]
      },
      include: {
        author: {
          select: {
            name: true,
            email: true,
            year: true,
            branch: true
          }
        },
        club: {
          select: {
            name: true,
            description: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: Math.floor(take / 2)
    });

    // Get ephemeral stories (24h)
    const stories = await prisma.campusPost.findMany({
      where: {
        isEphemeral: true,
        expiresAt: {
          gt: new Date()
        }
      },
      include: {
        author: {
          select: {
            name: true,
            email: true,
            year: true,
            branch: true
          }
        },
        club: {
          select: {
            name: true,
            description: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 10
    });

    // Combine and sort by creation date
    const feedItems = [
      ...events.map(event => ({
        type: 'event',
        ...event,
        registeredCount: event.registrations.length
      })),
      ...posts.map(post => ({
        type: 'post',
        ...post
      }))
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({
      feed: feedItems.slice(skip, skip + take),
      stories,
      hasMore: feedItems.length > skip + take
    });
  } catch (error) {
    next(error);
  }
});

// Create campus post
router.post('/', authenticateToken, requireRole(['ADMIN', 'CLUB_ADMIN']), async (req: AuthRequest, res, next) => {
  try {
    const postSchema = z.object({
      title: z.string().min(2).max(100),
      content: z.string().optional(),
      clubId: z.string().optional(),
      isEphemeral: z.boolean().optional()
    });

    const data = postSchema.parse(req.body);
    const userId = req.user!.id;

    // If clubId is provided, verify user is admin of that club
    if (data.clubId) {
      const club = await prisma.club.findUnique({
        where: { id: data.clubId }
      });

      if (!club || club.clubAdminId !== userId) {
        return res.status(403).json({ error: 'Not authorized to post for this club' });
      }
    }

    const expiresAt = data.isEphemeral ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null;

    const post = await prisma.campusPost.create({
      data: {
        ...data,
        authorId: userId,
        expiresAt
      },
      include: {
        author: {
          select: {
            name: true,
            email: true,
            year: true,
            branch: true
          }
        },
        club: {
          select: {
            name: true,
            description: true
          }
        }
      }
    });

    res.status(201).json(post);
  } catch (error) {
    next(error);
  }
});

// Get stories
router.get('/stories', async (req, res, next) => {
  try {
    const stories = await prisma.campusPost.findMany({
      where: {
        isEphemeral: true,
        expiresAt: {
          gt: new Date()
        }
      },
      include: {
        author: {
          select: {
            name: true,
            email: true,
            year: true,
            branch: true
          }
        },
        club: {
          select: {
            name: true,
            description: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json(stories);
  } catch (error) {
    next(error);
  }
});

// Delete post (author or admin only)
router.delete('/:id', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const post = await prisma.campusPost.findUnique({
      where: { id }
    });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check if user is author or admin
    if (post.authorId !== userId && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to delete this post' });
    }

    await prisma.campusPost.delete({
      where: { id }
    });

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
