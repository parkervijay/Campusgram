import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get all electives
router.get('/', async (req, res, next) => {
  try {
    const electives = await prisma.elective.findMany({
      include: {
        votes: {
          select: {
            vote: true,
            tip: true,
            user: {
              select: {
                name: true,
                year: true
              }
            }
          }
        },
        reviews: {
          select: {
            rating: true,
            comments: true,
            user: {
              select: {
                name: true,
                year: true
              }
            }
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    });

    // Calculate aggregated vote data
    const electivesWithStats = electives.map(elective => {
      const votes = elective.votes;
      const recommendCount = votes.filter(v => v.vote === 'RECOMMEND').length;
      const notRecommendCount = votes.filter(v => v.vote === 'NOT_RECOMMEND').length;
      const totalVotes = recommendCount + notRecommendCount;
      
      let recommendation = 'MIXED';
      if (totalVotes > 0) {
        const recommendPercentage = (recommendCount / totalVotes) * 100;
        if (recommendPercentage >= 70) {
          recommendation = 'RECOMMENDED';
        } else if (recommendPercentage <= 30) {
          recommendation = 'NOT_RECOMMENDED';
        }
      }

      return {
        ...elective,
        voteStats: {
          totalVotes,
          recommendCount,
          notRecommendCount,
          recommendation,
          recommendPercentage: totalVotes > 0 ? Math.round((recommendCount / totalVotes) * 100) : 0
        }
      };
    });

    res.json(electivesWithStats);
  } catch (error) {
    next(error);
  }
});

// Get elective by ID with vote summary
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const elective = await prisma.elective.findUnique({
      where: { id },
      include: {
        votes: {
          select: {
            vote: true,
            tip: true,
            user: {
              select: {
                name: true,
                year: true
              }
            }
          }
        },
        reviews: {
          select: {
            rating: true,
            comments: true,
            user: {
              select: {
                name: true,
                year: true
              }
            }
          }
        }
      }
    });

    if (!elective) {
      return res.status(404).json({ error: 'Elective not found' });
    }

    // Calculate vote summary
    const votes = elective.votes;
    const recommendCount = votes.filter(v => v.vote === 'RECOMMEND').length;
    const notRecommendCount = votes.filter(v => v.vote === 'NOT_RECOMMEND').length;
    const totalVotes = recommendCount + notRecommendCount;
    
    let recommendation = 'MIXED';
    if (totalVotes > 0) {
      const recommendPercentage = (recommendCount / totalVotes) * 100;
      if (recommendPercentage >= 70) {
        recommendation = 'RECOMMENDED';
      } else if (recommendPercentage <= 30) {
        recommendation = 'NOT_RECOMMENDED';
      }
    }

    const electiveWithStats = {
      ...elective,
      voteStats: {
        totalVotes,
        recommendCount,
        notRecommendCount,
        recommendation,
        recommendPercentage: totalVotes > 0 ? Math.round((recommendCount / totalVotes) * 100) : 0
      }
    };

    res.json(electiveWithStats);
  } catch (error) {
    next(error);
  }
});

// Vote on elective
router.post('/:id/vote', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const voteSchema = z.object({
      vote: z.enum(['RECOMMEND', 'NOT_RECOMMEND']),
      tip: z.string().max(200).optional()
    });

    const { vote, tip } = voteSchema.parse(req.body);

    // Check if elective exists
    const elective = await prisma.elective.findUnique({
      where: { id }
    });

    if (!elective) {
      return res.status(404).json({ error: 'Elective not found' });
    }

    // Check if user already voted
    const existingVote = await prisma.electiveVote.findUnique({
      where: {
        electiveId_userId: {
          electiveId: id,
          userId
        }
      }
    });

    if (existingVote) {
      // Update existing vote
      const updatedVote = await prisma.electiveVote.update({
        where: {
          electiveId_userId: {
            electiveId: id,
            userId
          }
        },
        data: {
          vote,
          tip
        }
      });

      res.json(updatedVote);
    } else {
      // Create new vote
      const newVote = await prisma.electiveVote.create({
        data: {
          electiveId: id,
          userId,
          vote,
          tip
        }
      });

      res.status(201).json(newVote);
    }
  } catch (error) {
    next(error);
  }
});

// Get votes for elective (admin view)
router.get('/:id/votes', authenticateToken, requireRole(['ADMIN', 'CLUB_ADMIN']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const votes = await prisma.electiveVote.findMany({
      where: { electiveId: id },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            year: true,
            branch: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json(votes);
  } catch (error) {
    next(error);
  }
});

// Create elective (admin/department only)
router.post('/', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const electiveSchema = z.object({
      code: z.string().min(2).max(10),
      name: z.string().min(2).max(100),
      department: z.string().min(2).max(50),
      description: z.string().optional()
    });

    const data = electiveSchema.parse(req.body);

    const elective = await prisma.elective.create({
      data
    });

    res.status(201).json(elective);
  } catch (error) {
    next(error);
  }
});

export default router;
