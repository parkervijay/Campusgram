import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get user by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        clubMemberships: {
          include: {
            club: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { passwordHash, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    next(error);
  }
});

// Get full profile (profile + electives + clubs + bio)
router.get('/:id/full', async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        clubMemberships: {
          include: {
            club: true
          }
        },
        electiveVotes: {
          include: {
            elective: true
          }
        },
        reviews: {
          include: {
            elective: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { passwordHash, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    next(error);
  }
});

// Update profile
router.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    
    // Check if user is updating their own profile or is admin
    if (req.user!.id !== id && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const updateProfileSchema = z.object({
      name: z.string().min(2).max(50).optional(),
      branch: z.string().optional(),
      year: z.number().int().min(1).max(5).optional(),
      cgpa: z.number().min(0).max(10).optional(),
      skills: z.array(z.string()).optional(),
      certifications: z.array(z.string()).optional(),
      projects: z.any().optional(),
      bio: z.string().max(500).optional()
    });

    const data = updateProfileSchema.parse(req.body);

    // Update user basic info
    const userUpdateData: any = {};
    if (data.name) userUpdateData.name = data.name;
    if (data.branch) userUpdateData.branch = data.branch;
    if (data.year) userUpdateData.year = data.year;
    if (data.cgpa) userUpdateData.cgpa = data.cgpa;

    const user = await prisma.user.update({
      where: { id },
      data: userUpdateData,
      include: {
        profile: true
      }
    });

    // Update profile
    const profileUpdateData: any = {};
    if (data.skills) profileUpdateData.skills = data.skills;
    if (data.certifications) profileUpdateData.certifications = data.certifications;
    if (data.projects) profileUpdateData.projects = data.projects;
    if (data.bio !== undefined) profileUpdateData.bio = data.bio;

    if (Object.keys(profileUpdateData).length > 0) {
      await prisma.profile.update({
        where: { userId: id },
        data: profileUpdateData
      });
    }

    const updatedUser = await prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        clubMemberships: {
          include: {
            club: true
          }
        }
      }
    });

    const { passwordHash, ...userWithoutPassword } = updatedUser!;
    res.json(userWithoutPassword);
  } catch (error) {
    next(error);
  }
});

// Search users
router.get('/search/users', async (req, res, next) => {
  try {
    const { q, branch, year, skills } = req.query;
    
    const where: any = {};

    if (q) {
      where.OR = [
        { name: { contains: q as string, mode: 'insensitive' } },
        { email: { contains: q as string, mode: 'insensitive' } }
      ];
    }

    if (branch) {
      where.branch = branch;
    }

    if (year) {
      where.year = parseInt(year as string);
    }

    if (skills) {
      const skillArray = (skills as string).split(',').map(s => s.trim());
      where.profile = {
        skills: {
          hasSome: skillArray
        }
      };
    }

    const users = await prisma.user.findMany({
      where,
      include: {
        profile: {
          select: {
            skills: true,
            certifications: true,
            bio: true
          }
        }
      },
      take: 20,
      orderBy: {
        name: 'asc'
      }
    });

    const usersWithoutPasswords = users.map(user => {
      const { passwordHash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });

    res.json(usersWithoutPasswords);
  } catch (error) {
    next(error);
  }
});

export default router;
