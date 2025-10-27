import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get all clubs
router.get('/', async (req, res, next) => {
  try {
    const clubs = await prisma.club.findMany({
      include: {
        clubAdmin: {
          select: {
            name: true,
            email: true
          }
        },
        members: {
          where: {
            status: 'APPROVED'
          },
          include: {
            user: {
              select: {
                name: true,
                year: true,
                branch: true
              }
            }
          }
        },
        events: {
          where: {
            isPublished: true,
            dateTime: {
              gte: new Date()
            }
          },
          take: 3,
          orderBy: {
            dateTime: 'asc'
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    });

    const clubsWithStats = clubs.map(club => ({
      ...club,
      memberCount: club.members.length,
      upcomingEventsCount: club.events.length
    }));

    res.json(clubsWithStats);
  } catch (error) {
    next(error);
  }
});

// Get club by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const club = await prisma.club.findUnique({
      where: { id },
      include: {
        clubAdmin: {
          select: {
            name: true,
            email: true,
            year: true,
            branch: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
                year: true,
                branch: true,
                cgpa: true
              }
            }
          },
          orderBy: {
            joinedAt: 'desc'
          }
        },
        events: {
          where: {
            isPublished: true
          },
          orderBy: {
            dateTime: 'desc'
          },
          take: 10
        }
      }
    });

    if (!club) {
      return res.status(404).json({ error: 'Club not found' });
    }

    const clubWithStats = {
      ...club,
      memberCount: club.members.filter(m => m.status === 'APPROVED').length,
      pendingMembersCount: club.members.filter(m => m.status === 'PENDING').length
    };

    res.json(clubWithStats);
  } catch (error) {
    next(error);
  }
});

// Create club
router.post('/', authenticateToken, requireRole(['ADMIN', 'CLUB_ADMIN']), async (req: AuthRequest, res, next) => {
  try {
    const clubSchema = z.object({
      name: z.string().min(2).max(100),
      description: z.string().optional(),
      tags: z.array(z.string()).optional()
    });

    const data = clubSchema.parse(req.body);
    const userId = req.user!.id;

    const club = await prisma.club.create({
      data: {
        ...data,
        clubAdminId: userId,
        tags: data.tags || []
      },
      include: {
        clubAdmin: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    res.status(201).json(club);
  } catch (error) {
    next(error);
  }
});

// Request to join club
router.post('/:id/join-request', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // Check if club exists
    const club = await prisma.club.findUnique({
      where: { id }
    });

    if (!club) {
      return res.status(404).json({ error: 'Club not found' });
    }

    // Check if user is already a member
    const existingMembership = await prisma.clubMember.findUnique({
      where: {
        clubId_userId: {
          clubId: id,
          userId
        }
      }
    });

    if (existingMembership) {
      return res.status(400).json({ error: 'Already a member or pending approval' });
    }

    const membership = await prisma.clubMember.create({
      data: {
        clubId: id,
        userId,
        status: 'PENDING'
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            year: true,
            branch: true
          }
        }
      }
    });

    res.status(201).json(membership);
  } catch (error) {
    next(error);
  }
});

// Approve member (club admin only)
router.post('/:id/approve-member', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { userId, status } = req.body;
    const adminId = req.user!.id;

    // Check if user is club admin
    const club = await prisma.club.findUnique({
      where: { id }
    });

    if (!club) {
      return res.status(404).json({ error: 'Club not found' });
    }

    if (club.clubAdminId !== adminId && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to approve members' });
    }

    const membership = await prisma.clubMember.update({
      where: {
        clubId_userId: {
          clubId: id,
          userId
        }
      },
      data: {
        status: status === 'approve' ? 'APPROVED' : 'REJECTED'
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            year: true,
            branch: true
          }
        }
      }
    });

    res.json(membership);
  } catch (error) {
    next(error);
  }
});

// Get club members
router.get('/:id/members', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.query;

    const where: any = { clubId: id };
    if (status) {
      where.status = status;
    }

    const members = await prisma.clubMember.findMany({
      where,
      include: {
        user: {
          select: {
            name: true,
            email: true,
            year: true,
            branch: true,
            cgpa: true
          }
        }
      },
      orderBy: {
        joinedAt: 'desc'
      }
    });

    res.json(members);
  } catch (error) {
    next(error);
  }
});

// Leave club
router.delete('/:id/membership', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const membership = await prisma.clubMember.findUnique({
      where: {
        clubId_userId: {
          clubId: id,
          userId
        }
      }
    });

    if (!membership) {
      return res.status(404).json({ error: 'Membership not found' });
    }

    await prisma.clubMember.delete({
      where: {
        clubId_userId: {
          clubId: id,
          userId
        }
      }
    });

    res.json({ message: 'Successfully left club' });
  } catch (error) {
    next(error);
  }
});

export default router;
