import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import multer from 'multer';
import csv from 'csv-parser';
import { Readable } from 'stream';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const signupSchema = z.object({
  name: z.string().min(2).max(50),
  email: z.string().email(),
  password: z.string().min(6),
  branch: z.string().optional(),
  year: z.number().int().min(1).max(5).optional(),
  cgpa: z.number().min(0).max(10).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

// Signup
router.post('/signup', async (req, res, next) => {
  try {
    const { name, email, password, branch, year, cgpa } = signupSchema.parse(req.body);

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        branch,
        year,
        cgpa,
        profile: {
          create: {
            skills: [],
            certifications: [],
            projects: {},
            bio: ''
          }
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        branch: true,
        year: true,
        cgpa: true
      }
    });

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      user,
      token
    });
  } catch (error) {
    next(error);
  }
});

// Login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        profile: true
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );

    const { passwordHash, ...userWithoutPassword } = user;

    res.json({
      user: userWithoutPassword,
      token
    });
  } catch (error) {
    next(error);
  }
});

// Seed import (admin only)
router.post('/seed-import', authenticateToken, requireRole(['ADMIN']), async (req, res, next) => {
  try {
    const upload = multer({ storage: multer.memoryStorage() });
    
    upload.single('csv')(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ error: 'File upload failed' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'CSV file required' });
      }

      const results: any[] = [];
      const stream = Readable.from(req.file.buffer.toString());

      stream
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
          try {
            const users = [];
            
            for (const row of results) {
              const passwordHash = await bcrypt.hash('password123', 12); // Default password
              
              const user = await prisma.user.create({
                data: {
                  name: row.name || 'Student',
                  email: row.email,
                  passwordHash,
                  branch: row.branch || 'CSE',
                  year: parseInt(row.year) || 2,
                  cgpa: parseFloat(row.cgpa) || 7.0,
                  profile: {
                    create: {
                      skills: row.skills ? row.skills.split(',').map((s: string) => s.trim()) : [],
                      certifications: [],
                      projects: {},
                      bio: ''
                    }
                  }
                }
              });
              
              users.push(user);
            }

            res.json({
              message: `Successfully imported ${users.length} users`,
              count: users.length
            });
          } catch (error) {
            next(error);
          }
        });
    });
  } catch (error) {
    next(error);
  }
});

// Get current user
router.get('/me', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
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

export default router;
