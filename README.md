# CampusGram - College Community Platform 🎓

**LinkedIn meets Instagram for College Life - Your Academic & Social Identity in One Place**

CampusGram is a comprehensive college community platform that replaces Instagram/WhatsApp/Teams for students, providing academic profiles, elective recommendations, campus events, and club management all in one place.

## ✨ Features

### 🏠 Four-Tab Navigation
- **Profile** - Complete academic profile with skills, certifications, CGPA, and bio
- **Electives** - Peer-reviewed elective recommendations with voting system
- **Campus** - Campus feed with events, announcements, and stories
- **Community** - Club directory, memberships, and event management

### 🎯 Core Functionality
- **Academic Profiles** - Showcase CGPA, skills, certifications, and projects
- **Elective Voting System** - Seniors vote Recommended/Not Recommended with tips
- **Campus Events** - Event creation, RSVP, and attendee management
- **Club Management** - Join clubs, manage memberships, and create events
- **Real-time Features** - Socket.io for live updates and notifications
- **AI Integration** - Optional elective summarizer and profile suggestions

### 🎨 Design
- **Cream/Brown Theme** - Cream `#FAF3E0` background, brown `#5C4033` header
- **Responsive Design** - Mobile-first with bottom navigation
- **Smooth Animations** - Framer Motion for polished interactions
- **Glass Morphism** - Modern UI with neumorphic cards

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd campusgram
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   # Backend
   cd backend
   cp env.example .env
   
   # Edit .env with your configuration
   DATABASE_URL="postgresql://username:password@localhost:5432/campusgram"
   JWT_SECRET="your-super-secret-jwt-key"
   PORT=3001
   FRONTEND_URL="http://localhost:5173"
   OPENAI_API_KEY="" # Optional for AI features
   ```

4. **Set up the database**
   ```bash
   # Run migrations
   npm run migrate
   
   # Seed with sample data
   npm run seed
   ```

5. **Start the development servers**
   ```bash
   # Start both frontend and backend
   npm run dev
   
   # Or start individually
   npm run dev --workspace backend
   npm run dev --workspace frontend
   ```

6. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001
   - Health Check: http://localhost:3001/health

## 🔑 Demo Credentials

```
Student: amit.kumar@college.edu / password123
Admin: rajesh.verma@college.edu / password123
```

## 📁 Project Structure

```
campusgram/
├── backend/                 # Node.js + Express API
│   ├── src/
│   │   ├── routes/         # API endpoints
│   │   ├── middleware/     # Auth & error handling
│   │   ├── socket/        # Socket.io handlers
│   │   └── scripts/       # Database seeding
│   ├── prisma/            # Database schema
│   └── package.json
├── frontend/               # React + Vite frontend
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Main page components
│   │   ├── hooks/         # Custom hooks
│   │   └── App.tsx
│   └── package.json
└── package.json           # Root workspace config
```

## 🛠️ API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Users & Profiles
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user profile
- `GET /api/users/:id/full` - Get full profile with relations
- `GET /api/search/users` - Search users

### Electives
- `GET /api/electives` - Get all electives with vote stats
- `GET /api/electives/:id` - Get elective details
- `POST /api/electives/:id/vote` - Vote on elective
- `POST /api/electives` - Create elective (admin)

### Events
- `GET /api/events` - Get all events
- `POST /api/events` - Create event
- `POST /api/events/:id/register` - Register for event
- `GET /api/events/:id/attendees` - Get event attendees

### Clubs
- `GET /api/clubs` - Get all clubs
- `POST /api/clubs/:id/join-request` - Request to join club
- `GET /api/clubs/:id/members` - Get club members

### AI Features (Optional)
- `POST /api/ai/elective-summarizer` - Get AI elective summary
- `POST /api/ai/profile-suggestor` - Get AI profile suggestions

## 🗄️ Database Schema

### Core Models
- **Users** - Student/admin accounts with basic info
- **Profiles** - Extended user profiles with skills, certifications
- **Electives** - Course information and metadata
- **ElectiveVotes** - Student votes and tips on electives
- **Clubs** - Club information and admin details
- **ClubMembers** - Club membership relationships
- **Events** - Campus events and RSVP management
- **Messages** - Real-time messaging system
- **Notifications** - In-app notification system

## 🎨 UI Components

### Design System
- **Colors**: Cream background, brown headers, purple/orange accents
- **Typography**: Inter font family
- **Components**: Neumorphic cards, glass morphism effects
- **Animations**: Framer Motion for smooth transitions
- **Icons**: Lucide React icon library

### Key Components
- `Layout` - Four-tab navigation with responsive design
- `Login/Register` - Authentication forms with validation
- `Campus` - Home feed with events and posts
- `Electives` - Voting system with aggregated recommendations
- `Profile` - Academic profile management
- `Community` - Club directory and management

## 🔧 Development

### Available Scripts
```bash
# Development
npm run dev              # Start both frontend and backend
npm run dev --workspace backend   # Backend only
npm run dev --workspace frontend  # Frontend only

# Database
npm run migrate          # Run Prisma migrations
npm run seed            # Seed database with sample data

# Building
npm run build           # Build both frontend and backend

# Testing
npm run test            # Run tests
npm run lint            # Run ESLint
npm run format          # Format code with Prettier
```

### Environment Variables
```bash
# Required
DATABASE_URL=postgresql://user:pass@localhost:5432/campusgram
JWT_SECRET=your-secret-key
PORT=3001
FRONTEND_URL=http://localhost:5173

# Optional
OPENAI_API_KEY=sk-...          # For AI features
SMTP_HOST=smtp.gmail.com       # For email notifications
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## 🧪 Testing

### Sample API Requests
```bash
# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"amit.kumar@college.edu","password":"password123"}'

# Get electives
curl http://localhost:3001/api/electives

# Vote on elective
curl -X POST http://localhost:3001/api/electives/{electiveId}/vote \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"vote":"RECOMMEND","tip":"Great course!"}'

# Register for event
curl -X POST http://localhost:3001/api/events/{eventId}/register \
  -H "Authorization: Bearer {token}"
```

## 🚀 Deployment

### Docker Setup
```dockerfile
# Backend Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["npm", "start"]
```

### Production Checklist
- [ ] Set production environment variables
- [ ] Configure PostgreSQL database
- [ ] Set up SSL certificates
- [ ] Configure reverse proxy (nginx)
- [ ] Set up monitoring and logging
- [ ] Configure backup strategy

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Check the documentation
- Review the API endpoints

## 🎯 Roadmap

- [ ] Mobile app (React Native)
- [ ] Advanced AI features
- [ ] Video meeting integration
- [ ] File sharing system
- [ ] Calendar integration
- [ ] Push notifications
- [ ] Multi-language support

---

**CampusGram MVP Ready ✅**

Built with ❤️ for college communities worldwide.
