import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clear existing data
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.connection.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.event.deleteMany();
  await prisma.clubMember.deleteMany();
  await prisma.club.deleteMany();
  await prisma.review.deleteMany();
  await prisma.electiveVote.deleteMany();
  await prisma.elective.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();

  console.log('🗑️ Cleared existing data');

  // Create users
  const passwordHash = await bcrypt.hash('password123', 12);

  const users = await Promise.all([
    prisma.user.create({
      data: {
        name: 'Amit Kumar',
        email: 'amit.kumar@college.edu',
        passwordHash,
        role: 'STUDENT',
        branch: 'CSE',
        year: 4,
        cgpa: 8.5,
        profile: {
          create: {
            skills: ['Python', 'React', 'Machine Learning', 'Data Analysis'],
            certifications: ['AWS Cloud Practitioner', 'Google Data Analytics'],
            projects: {
              'E-commerce Platform': 'Full-stack web application with React and Node.js',
              'ML Sentiment Analysis': 'NLP project analyzing social media sentiment'
            },
            bio: 'Passionate about technology and innovation. Love building scalable applications.'
          }
        }
      }
    }),
    prisma.user.create({
      data: {
        name: 'Priya Sharma',
        email: 'priya.sharma@college.edu',
        passwordHash,
        role: 'STUDENT',
        branch: 'CSE',
        year: 3,
        cgpa: 9.2,
        profile: {
          create: {
            skills: ['JavaScript', 'Node.js', 'MongoDB', 'UI/UX Design'],
            certifications: ['Google UX Design', 'MongoDB Developer'],
            projects: {
              'Campus Navigation App': 'Mobile app for campus navigation with AR features',
              'Study Group Platform': 'Platform connecting students for group studies'
            },
            bio: 'UI/UX enthusiast and full-stack developer. Always eager to learn new technologies.'
          }
        }
      }
    }),
    prisma.user.create({
      data: {
        name: 'Rahul Singh',
        email: 'rahul.singh@college.edu',
        passwordHash,
        role: 'STUDENT',
        branch: 'ECE',
        year: 2,
        cgpa: 7.8,
        profile: {
          create: {
            skills: ['C++', 'Arduino', 'IoT', 'Embedded Systems'],
            certifications: ['Arduino Fundamentals'],
            projects: {
              'Smart Home System': 'IoT-based home automation system',
              'Weather Station': 'Arduino-based weather monitoring device'
            },
            bio: 'Electronics and IoT enthusiast. Love tinkering with hardware and sensors.'
          }
        }
      }
    }),
    prisma.user.create({
      data: {
        name: 'Sneha Patel',
        email: 'sneha.patel@college.edu',
        passwordHash,
        role: 'STUDENT',
        branch: 'CSE',
        year: 2,
        cgpa: 8.9,
        profile: {
          create: {
            skills: ['Java', 'Spring Boot', 'MySQL', 'Android Development'],
            certifications: ['Oracle Java SE', 'Android Developer'],
            projects: {
              'Task Management App': 'Android app for personal task management',
              'Library Management System': 'Web application for library operations'
            },
            bio: 'Mobile app developer with a passion for creating user-friendly applications.'
          }
        }
      }
    }),
    prisma.user.create({
      data: {
        name: 'Dr. Rajesh Verma',
        email: 'rajesh.verma@college.edu',
        passwordHash,
        role: 'ADMIN',
        branch: 'CSE',
        year: null,
        cgpa: null,
        profile: {
          create: {
            skills: ['Machine Learning', 'Deep Learning', 'Research', 'Teaching'],
            certifications: ['PhD Computer Science', 'AWS Machine Learning Specialty'],
            projects: {
              'AI Research Lab': 'Leading AI research initiatives',
              'Educational Platform': 'Online learning platform for students'
            },
            bio: 'Professor and researcher in AI/ML. Passionate about education and technology.'
          }
        }
      }
    })
  ]);

  console.log('👥 Created users');

  // Create electives
  const electives = await Promise.all([
    prisma.elective.create({
      data: {
        code: 'CS401',
        name: 'Machine Learning',
        department: 'CSE',
        description: 'Introduction to machine learning algorithms and applications'
      }
    }),
    prisma.elective.create({
      data: {
        code: 'CS402',
        name: 'Data Visualization',
        department: 'CSE',
        description: 'Techniques for visualizing and presenting data effectively'
      }
    }),
    prisma.elective.create({
      data: {
        code: 'CS403',
        name: 'IoT Systems',
        department: 'CSE',
        description: 'Internet of Things systems design and implementation'
      }
    })
  ]);

  console.log('📚 Created electives');

  // Create elective votes
  await Promise.all([
    // Amit's votes (senior)
    prisma.electiveVote.create({
      data: {
        electiveId: electives[0].id,
        userId: users[0].id,
        vote: 'RECOMMEND',
        tip: 'Great course! Professor explains concepts clearly and projects are practical.'
      }
    }),
    prisma.electiveVote.create({
      data: {
        electiveId: electives[1].id,
        userId: users[0].id,
        vote: 'RECOMMEND',
        tip: 'Very useful for data analysis. Good mix of theory and hands-on work.'
      }
    }),
    prisma.electiveVote.create({
      data: {
        electiveId: electives[2].id,
        userId: users[0].id,
        vote: 'NOT_RECOMMEND',
        tip: 'Too much hardware focus, not enough programming.'
      }
    }),
    // Priya's votes (senior)
    prisma.electiveVote.create({
      data: {
        electiveId: electives[0].id,
        userId: users[1].id,
        vote: 'RECOMMEND',
        tip: 'Excellent course! Assignments are challenging but rewarding.'
      }
    }),
    prisma.electiveVote.create({
      data: {
        electiveId: electives[1].id,
        userId: users[1].id,
        vote: 'RECOMMEND',
        tip: 'Perfect for anyone interested in data science. Highly recommended!'
      }
    }),
    prisma.electiveVote.create({
      data: {
        electiveId: electives[2].id,
        userId: users[1].id,
        vote: 'RECOMMEND',
        tip: 'Interesting course if you like hardware. Good for IoT projects.'
      }
    })
  ]);

  console.log('🗳️ Created elective votes');

  // Create clubs
  const clubs = await Promise.all([
    prisma.club.create({
      data: {
        name: 'Coding Club',
        description: 'A community of passionate programmers and developers',
        tags: ['Programming', 'Development', 'Coding'],
        clubAdminId: users[0].id
      }
    }),
    prisma.club.create({
      data: {
        name: 'AI Research Lab',
        description: 'Exploring artificial intelligence and machine learning',
        tags: ['AI', 'Machine Learning', 'Research'],
        clubAdminId: users[4].id
      }
    }),
    prisma.club.create({
      data: {
        name: 'IoT Innovation Hub',
        description: 'Building the future with Internet of Things',
        tags: ['IoT', 'Hardware', 'Innovation'],
        clubAdminId: users[2].id
      }
    })
  ]);

  console.log('🏛️ Created clubs');

  // Create club memberships
  await Promise.all([
    // Coding Club members
    prisma.clubMember.create({
      data: {
        clubId: clubs[0].id,
        userId: users[0].id,
        status: 'APPROVED',
        role: 'President'
      }
    }),
    prisma.clubMember.create({
      data: {
        clubId: clubs[0].id,
        userId: users[1].id,
        status: 'APPROVED',
        role: 'Vice President'
      }
    }),
    prisma.clubMember.create({
      data: {
        clubId: clubs[0].id,
        userId: users[3].id,
        status: 'APPROVED',
        role: 'Member'
      }
    }),
    // AI Research Lab members
    prisma.clubMember.create({
      data: {
        clubId: clubs[1].id,
        userId: users[4].id,
        status: 'APPROVED',
        role: 'Director'
      }
    }),
    prisma.clubMember.create({
      data: {
        clubId: clubs[1].id,
        userId: users[0].id,
        status: 'APPROVED',
        role: 'Research Lead'
      }
    }),
    prisma.clubMember.create({
      data: {
        clubId: clubs[1].id,
        userId: users[1].id,
        status: 'APPROVED',
        role: 'Member'
      }
    }),
    // IoT Innovation Hub members
    prisma.clubMember.create({
      data: {
        clubId: clubs[2].id,
        userId: users[2].id,
        status: 'APPROVED',
        role: 'President'
      }
    }),
    prisma.clubMember.create({
      data: {
        clubId: clubs[2].id,
        userId: users[3].id,
        status: 'PENDING',
        role: null
      }
    })
  ]);

  console.log('👥 Created club memberships');

  // Create events
  const events = await Promise.all([
    prisma.event.create({
      data: {
        title: 'Annual Hackathon 2024',
        description: 'Join us for a 48-hour coding marathon! Build innovative solutions and win exciting prizes.',
        organizerClubId: clubs[0].id,
        organizerUserId: users[0].id,
        dateTime: new Date('2024-12-15T09:00:00Z'),
        location: 'Main Auditorium',
        capacity: 100,
        isPublished: true
      }
    }),
    prisma.event.create({
      data: {
        title: 'AI in Healthcare - Guest Talk',
        description: 'Dr. Sarah Johnson from TechCorp will discuss AI applications in healthcare.',
        organizerClubId: clubs[1].id,
        organizerUserId: users[4].id,
        dateTime: new Date('2024-11-20T14:00:00Z'),
        location: 'Conference Room A',
        capacity: 50,
        isPublished: true
      }
    }),
    prisma.event.create({
      data: {
        title: 'IoT Workshop - Sensors & Connectivity',
        description: 'Hands-on workshop on IoT sensors and wireless connectivity protocols.',
        organizerClubId: clubs[2].id,
        organizerUserId: users[2].id,
        dateTime: new Date('2024-11-25T10:00:00Z'),
        location: 'Lab 3',
        capacity: 30,
        isPublished: true
      }
    })
  ]);

  console.log('📅 Created events');

  // Create event registrations
  await Promise.all([
    // Hackathon registrations
    prisma.registration.create({
      data: {
        eventId: events[0].id,
        userId: users[1].id,
        status: 'REGISTERED'
      }
    }),
    prisma.registration.create({
      data: {
        eventId: events[0].id,
        userId: users[2].id,
        status: 'REGISTERED'
      }
    }),
    prisma.registration.create({
      data: {
        eventId: events[0].id,
        userId: users[3].id,
        status: 'REGISTERED'
      }
    }),
    // AI Talk registrations
    prisma.registration.create({
      data: {
        eventId: events[1].id,
        userId: users[0].id,
        status: 'REGISTERED'
      }
    }),
    prisma.registration.create({
      data: {
        eventId: events[1].id,
        userId: users[1].id,
        status: 'REGISTERED'
      }
    }),
    // IoT Workshop registrations
    prisma.registration.create({
      data: {
        eventId: events[2].id,
        userId: users[3].id,
        status: 'REGISTERED'
      }
    })
  ]);

  console.log('📝 Created event registrations');

  // Create campus posts
  await Promise.all([
    prisma.campusPost.create({
      data: {
        title: 'Welcome to CampusGram!',
        content: 'Welcome to our new campus community platform. Connect with peers, discover electives, and stay updated with campus events.',
        authorId: users[4].id,
        isEphemeral: false
      }
    }),
    prisma.campusPost.create({
      data: {
        title: 'Coding Club Recruitment',
        content: 'Join our coding club! We meet every Friday at 6 PM in Lab 1. All skill levels welcome!',
        authorId: users[0].id,
        clubId: clubs[0].id,
        isEphemeral: false
      }
    }),
    prisma.campusPost.create({
      data: {
        title: 'Quick Study Session',
        content: 'Anyone up for a quick ML study session? DM me!',
        authorId: users[1].id,
        isEphemeral: true,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      }
    })
  ]);

  console.log('📢 Created campus posts');

  // Create connections
  await Promise.all([
    prisma.connection.create({
      data: {
        user1Id: users[0].id,
        user2Id: users[1].id,
        status: 'ACCEPTED'
      }
    }),
    prisma.connection.create({
      data: {
        user1Id: users[0].id,
        user2Id: users[2].id,
        status: 'PENDING'
      }
    }),
    prisma.connection.create({
      data: {
        user1Id: users[1].id,
        user2Id: users[3].id,
        status: 'ACCEPTED'
      }
    })
  ]);

  console.log('🤝 Created connections');

  // Create notifications
  await Promise.all([
    prisma.notification.create({
      data: {
        userId: users[1].id,
        type: 'EVENT_REMINDER',
        payload: {
          eventId: events[0].id,
          eventTitle: 'Annual Hackathon 2024',
          message: 'Hackathon starts in 2 days!'
        }
      }
    }),
    prisma.notification.create({
      data: {
        userId: users[2].id,
        type: 'CLUB_INVITE',
        payload: {
          clubId: clubs[0].id,
          clubName: 'Coding Club',
          message: 'You have been invited to join Coding Club'
        }
      }
    })
  ]);

  console.log('🔔 Created notifications');

  console.log('✅ Database seeding completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`- Users: ${users.length}`);
  console.log(`- Electives: ${electives.length}`);
  console.log(`- Clubs: ${clubs.length}`);
  console.log(`- Events: ${events.length}`);
  console.log('\n🔑 Test Credentials:');
  console.log('Email: amit.kumar@college.edu | Password: password123');
  console.log('Email: priya.sharma@college.edu | Password: password123');
  console.log('Email: rajesh.verma@college.edu | Password: password123 (Admin)');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
