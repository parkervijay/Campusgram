import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
const prisma = new PrismaClient();

// Create meeting
router.post('/', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const meetingSchema = z.object({
      title: z.string().min(2).max(100),
      description: z.string().optional(),
      scheduledTime: z.string().datetime().optional(),
      participants: z.array(z.string()).optional()
    });

    const data = meetingSchema.parse(req.body);
    const userId = req.user!.id;

    // Generate meeting link using Jitsi Meet format
    const meetingId = uuidv4().substring(0, 8);
    const meetingLink = `https://meet.jit.si/campusgram-${meetingId}`;

    // Store meeting info (optional - for future features)
    const meeting = {
      id: meetingId,
      title: data.title,
      description: data.description,
      meetingLink,
      organizerId: userId,
      scheduledTime: data.scheduledTime ? new Date(data.scheduledTime) : null,
      participants: data.participants || [],
      createdAt: new Date()
    };

    res.status(201).json({
      ...meeting,
      message: 'Meeting created successfully. Share the link with participants.'
    });
  } catch (error) {
    next(error);
  }
});

// Get meeting info
router.get('/:id', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    // For now, return a generated meeting link
    // In a full implementation, you'd store and retrieve meeting data from database
    const meetingLink = `https://meet.jit.si/campusgram-${id}`;

    res.json({
      id,
      meetingLink,
      status: 'active',
      message: 'Meeting link generated'
    });
  } catch (error) {
    next(error);
  }
});

// Generate quick meeting link
router.post('/quick', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const meetingId = uuidv4().substring(0, 8);
    const meetingLink = `https://meet.jit.si/campusgram-${meetingId}`;

    res.json({
      meetingId,
      meetingLink,
      message: 'Quick meeting link generated'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
