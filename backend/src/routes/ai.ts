import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import OpenAI from 'openai';

const router = Router();
const prisma = new PrismaClient();

// Initialize OpenAI client (optional)
const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
}) : null;

// Elective summarizer
router.post('/elective-summarizer', async (req, res, next) => {
  try {
    const { electiveId } = req.body;

    if (!electiveId) {
      return res.status(400).json({ error: 'Elective ID required' });
    }

    const elective = await prisma.elective.findUnique({
      where: { id: electiveId },
      include: {
        votes: {
          include: {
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

    // Calculate vote statistics
    const votes = elective.votes;
    const recommendCount = votes.filter(v => v.vote === 'RECOMMEND').length;
    const notRecommendCount = votes.filter(v => v.vote === 'NOT_RECOMMEND').length;
    const totalVotes = recommendCount + notRecommendCount;

    // Extract tips
    const tips = votes.filter(v => v.tip).map(v => v.tip);

    // Fallback to deterministic analysis if no AI key
    if (!openai) {
      const difficulty = totalVotes > 0 ? 
        Math.round((notRecommendCount / totalVotes) * 10) : 5;
      
      const pros = tips.filter(tip => 
        tip && (tip.toLowerCase().includes('good') || 
                tip.toLowerCase().includes('great') || 
                tip.toLowerCase().includes('easy') ||
                tip.toLowerCase().includes('interesting'))
      ).slice(0, 3);

      const cons = tips.filter(tip => 
        tip && (tip.toLowerCase().includes('hard') || 
                tip.toLowerCase().includes('difficult') || 
                tip.toLowerCase().includes('heavy') ||
                tip.toLowerCase().includes('boring'))
      ).slice(0, 3);

      return res.json({
        elective: elective.name,
        difficulty: difficulty,
        pros: pros.length > 0 ? pros : ['No specific pros mentioned'],
        cons: cons.length > 0 ? cons : ['No specific cons mentioned'],
        summary: `Based on ${totalVotes} votes: ${recommendCount} recommend, ${notRecommendCount} don't recommend`,
        aiGenerated: false
      });
    }

    // AI-powered analysis
    try {
      const prompt = `Analyze this elective course based on student feedback:

Course: ${elective.name}
Description: ${elective.description || 'No description available'}

Student Tips:
${tips.map(tip => `- ${tip}`).join('\n')}

Vote Summary: ${recommendCount} recommend, ${notRecommendCount} don't recommend (${totalVotes} total votes)

Please provide:
1. Difficulty level (1-10)
2. Top 3 pros
3. Top 3 cons
4. Brief summary (2-3 sentences)

Format as JSON with keys: difficulty, pros, cons, summary`;

      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 300,
        temperature: 0.7
      });

      const aiResponse = JSON.parse(completion.choices[0].message.content || '{}');

      res.json({
        elective: elective.name,
        difficulty: aiResponse.difficulty || 5,
        pros: aiResponse.pros || ['No specific pros mentioned'],
        cons: aiResponse.cons || ['No specific cons mentioned'],
        summary: aiResponse.summary || `Based on ${totalVotes} votes: ${recommendCount} recommend, ${notRecommendCount} don't recommend`,
        aiGenerated: true
      });
    } catch (aiError) {
      // Fallback to deterministic analysis if AI fails
      const difficulty = totalVotes > 0 ? 
        Math.round((notRecommendCount / totalVotes) * 10) : 5;
      
      res.json({
        elective: elective.name,
        difficulty: difficulty,
        pros: tips.slice(0, 3),
        cons: tips.slice(0, 3),
        summary: `Based on ${totalVotes} votes: ${recommendCount} recommend, ${notRecommendCount} don't recommend`,
        aiGenerated: false
      });
    }
  } catch (error) {
    next(error);
  }
});

// Profile suggestor (optional AI feature)
router.post('/profile-suggestor', async (req, res, next) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        electiveVotes: {
          include: {
            elective: true
          }
        },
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

    // Fallback to deterministic suggestions if no AI key
    if (!openai) {
      const suggestedCerts = [
        'AWS Cloud Practitioner',
        'Google Data Analytics',
        'Microsoft Azure Fundamentals'
      ];

      const suggestedClubs = await prisma.club.findMany({
        where: {
          tags: {
            hasSome: user.profile?.skills || []
          }
        },
        take: 2,
        orderBy: {
          members: {
            _count: 'desc'
          }
        }
      });

      const suggestedSkills = [
        'Python',
        'JavaScript',
        'Data Analysis',
        'Project Management',
        'Public Speaking'
      ].filter(skill => !user.profile?.skills.includes(skill));

      return res.json({
        suggestedCertifications: suggestedCerts.slice(0, 3),
        suggestedClubs: suggestedClubs.map(club => club.name),
        suggestedSkills: suggestedSkills.slice(0, 2),
        aiGenerated: false
      });
    }

    // AI-powered suggestions
    try {
      const prompt = `Based on this student's profile, suggest improvements:

Student: ${user.name}
Branch: ${user.branch || 'Not specified'}
Year: ${user.year || 'Not specified'}
CGPA: ${user.cgpa || 'Not specified'}
Current Skills: ${user.profile?.skills.join(', ') || 'None'}
Current Certifications: ${user.profile?.certifications.join(', ') || 'None'}
Electives Taken: ${user.electiveVotes.map(v => v.elective.name).join(', ') || 'None'}
Club Memberships: ${user.clubMemberships.map(m => m.club.name).join(', ') || 'None'}

Please suggest:
1. 3 relevant certifications
2. 2 clubs to join
3. 2 skills to develop

Format as JSON with keys: certifications, clubs, skills`;

      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 200,
        temperature: 0.7
      });

      const aiResponse = JSON.parse(completion.choices[0].message.content || '{}');

      res.json({
        suggestedCertifications: aiResponse.certifications || [],
        suggestedClubs: aiResponse.clubs || [],
        suggestedSkills: aiResponse.skills || [],
        aiGenerated: true
      });
    } catch (aiError) {
      // Fallback to deterministic suggestions
      const suggestedCerts = [
        'AWS Cloud Practitioner',
        'Google Data Analytics',
        'Microsoft Azure Fundamentals'
      ];

      const suggestedClubs = await prisma.club.findMany({
        take: 2,
        orderBy: {
          members: {
            _count: 'desc'
          }
        }
      });

      const suggestedSkills = [
        'Python',
        'JavaScript',
        'Data Analysis',
        'Project Management',
        'Public Speaking'
      ].filter(skill => !user.profile?.skills.includes(skill));

      res.json({
        suggestedCertifications: suggestedCerts.slice(0, 3),
        suggestedClubs: suggestedClubs.map(club => club.name),
        suggestedSkills: suggestedSkills.slice(0, 2),
        aiGenerated: false
      });
    }
  } catch (error) {
    next(error);
  }
});

export default router;
