import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  Calendar, 
  MapPin, 
  Clock, 
  Plus, 
  Search,
  Filter,
  UserPlus,
  Crown,
  MessageCircle,
  Star,
  TrendingUp,
  CheckCircle,
  XCircle
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/ui/LoadingSpinner';

interface Club {
  id: string;
  name: string;
  description?: string;
  tags: string[];
  clubAdmin: {
    name: string;
    email: string;
  };
  memberCount: number;
  upcomingEventsCount: number;
  members?: Array<{
    user: {
      name: string;
      year?: number;
      branch?: string;
    };
    role?: string;
    status: string;
  }>;
}

interface Event {
  id: string;
  title: string;
  description?: string;
  dateTime: string;
  location?: string;
  capacity?: number;
  registeredCount: number;
  isFull: boolean;
  organizerClub?: {
    name: string;
  };
}

const Community: React.FC = () => {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTag, setFilterTag] = useState('all');
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [showClubModal, setShowClubModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinMessage, setJoinMessage] = useState('');

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [clubsResponse, eventsResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/clubs`),
        axios.get(`${API_BASE_URL}/api/events`)
      ]);
      
      setClubs(clubsResponse.data);
      setEvents(eventsResponse.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load community data');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinClub = async (clubId: string) => {
    try {
      await axios.post(`${API_BASE_URL}/api/clubs/${clubId}/join-request`);
      toast.success('Join request sent successfully!');
      setShowJoinModal(false);
      fetchData();
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to send join request';
      toast.error(message);
    }
  };

  const handleEventRegistration = async (eventId: string) => {
    try {
      await axios.post(`${API_BASE_URL}/api/events/${eventId}/register`);
      toast.success('Successfully registered for the event!');
      fetchData();
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to register for event';
      toast.error(message);
    }
  };

  const getAllTags = () => {
    const allTags = clubs.flatMap(club => club.tags);
    return [...new Set(allTags)];
  };

  const filteredClubs = clubs.filter(club => {
    const matchesSearch = club.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         club.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         club.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesTag = filterTag === 'all' || club.tags.includes(filterTag);
    
    return matchesSearch && matchesTag;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-brown">Community</h1>
          <p className="text-brown/70 mt-1">Connect with clubs and discover opportunities</p>
        </div>
        
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create Club
        </motion.button>
      </div>

      {/* Search and Filter */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-brown/50" />
            <input
              type="text"
              placeholder="Search clubs by name, description, or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          
          <div className="flex gap-2 overflow-x-auto">
            <motion.button
              onClick={() => setFilterTag('all')}
              className={`px-4 py-2 rounded-xl font-medium transition-colors whitespace-nowrap ${
                filterTag === 'all'
                  ? 'bg-accent-purple text-white'
                  : 'bg-white/50 text-brown hover:bg-white/70'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              All
            </motion.button>
            {getAllTags().map((tag) => (
              <motion.button
                key={tag}
                onClick={() => setFilterTag(tag)}
                className={`px-4 py-2 rounded-xl font-medium transition-colors whitespace-nowrap ${
                  filterTag === tag
                    ? 'bg-accent-purple text-white'
                    : 'bg-white/50 text-brown hover:bg-white/70'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {tag}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Trending Events */}
      {events.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card"
        >
          <h2 className="text-lg font-semibold text-brown mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-accent-orange" />
            Trending Events
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.slice(0, 3).map((event) => (
              <motion.div
                key={event.id}
                whileHover={{ scale: 1.02 }}
                className="p-4 bg-white/50 rounded-xl border border-brown/10"
              >
                <h3 className="font-semibold text-brown mb-2">{event.title}</h3>
                <div className="space-y-1 text-sm text-brown/60">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {new Date(event.dateTime).toLocaleDateString()}
                  </div>
                  {event.location && (
                    <div className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {event.location}
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {event.registeredCount} registered
                  </div>
                </div>
                <motion.button
                  onClick={() => handleEventRegistration(event.id)}
                  disabled={event.isFull}
                  className={`w-full mt-3 px-4 py-2 rounded-xl font-medium transition-colors ${
                    event.isFull
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'btn-primary'
                  }`}
                  whileHover={{ scale: event.isFull ? 1 : 1.02 }}
                  whileTap={{ scale: event.isFull ? 1 : 0.98 }}
                >
                  {event.isFull ? 'Full' : 'Register'}
                </motion.button>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Clubs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClubs.map((club, index) => (
          <motion.div
            key={club.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="card-hover cursor-pointer"
            onClick={() => {
              setSelectedClub(club);
              setShowClubModal(true);
            }}
          >
            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="w-5 h-5 text-accent-purple" />
                    <span className="text-sm font-medium text-accent-purple">Club</span>
                  </div>
                  <h3 className="text-lg font-semibold text-brown mb-1">{club.name}</h3>
                  {club.description && (
                    <p className="text-brown/70 text-sm line-clamp-2">{club.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Crown className="w-4 h-4 text-accent-orange" />
                  <span className="text-xs text-brown/60">{club.clubAdmin.name}</span>
                </div>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1">
                {club.tags.slice(0, 3).map((tag, idx) => (
                  <span key={idx} className="badge bg-accent-purple/10 text-accent-purple border border-accent-purple/20 text-xs">
                    {tag}
                  </span>
                ))}
                {club.tags.length > 3 && (
                  <span className="text-xs text-brown/60">+{club.tags.length - 3} more</span>
                )}
              </div>

              {/* Stats */}
              <div className="flex items-center justify-between text-sm text-brown/60">
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  <span>{club.memberCount} members</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{club.upcomingEventsCount} events</span>
                </div>
              </div>

              {/* Action Button */}
              <motion.button
                className="w-full btn-outline text-sm py-2"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedClub(club);
                  setShowJoinModal(true);
                }}
              >
                <UserPlus className="w-4 h-4 inline mr-2" />
                Join Club
              </motion.button>
            </div>
          </motion.div>
        ))}
      </div>

      {filteredClubs.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12"
        >
          <div className="text-brown/50 text-lg">No clubs found</div>
          <p className="text-brown/40 mt-2">
            {searchQuery ? 'Try adjusting your search terms' : 'No clubs match your current filters'}
          </p>
        </motion.div>
      )}

      {/* Club Details Modal */}
      {showClubModal && selectedClub && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setShowClubModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-cream rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-brown">{selectedClub.name}</h2>
                  <p className="text-brown/60">Admin: {selectedClub.clubAdmin.name}</p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowClubModal(false)}
                  className="p-2 rounded-lg hover:bg-brown/10 transition-colors"
                >
                  <XCircle className="w-6 h-6 text-brown/60" />
                </motion.button>
              </div>

              {/* Description */}
              {selectedClub.description && (
                <div className="card">
                  <h3 className="font-semibold text-brown mb-2">About</h3>
                  <p className="text-brown/70">{selectedClub.description}</p>
                </div>
              )}

              {/* Tags */}
              <div className="card">
                <h3 className="font-semibold text-brown mb-3">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedClub.tags.map((tag, idx) => (
                    <span key={idx} className="badge bg-accent-purple/10 text-accent-purple border border-accent-purple/20">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Members */}
              {selectedClub.members && selectedClub.members.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold text-brown mb-3">Members ({selectedClub.memberCount})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {selectedClub.members.slice(0, 6).map((member, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-white/50 rounded-xl">
                        <div>
                          <div className="font-medium text-brown">{member.user.name}</div>
                          <div className="text-sm text-brown/60">
                            {member.user.year && `Year ${member.user.year}`}
                            {member.user.branch && ` • ${member.user.branch}`}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {member.role && (
                            <span className="text-xs px-2 py-1 bg-accent-purple/10 text-accent-purple rounded-full">
                              {member.role}
                            </span>
                          )}
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            member.status === 'APPROVED' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {member.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 justify-end">
                <motion.button
                  onClick={() => setShowClubModal(false)}
                  className="btn-outline"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Close
                </motion.button>
                <motion.button
                  onClick={() => {
                    setShowClubModal(false);
                    setShowJoinModal(true);
                  }}
                  className="btn-primary"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Join Club
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Join Club Modal */}
      {showJoinModal && selectedClub && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setShowJoinModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-cream rounded-2xl p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-brown">Join {selectedClub.name}</h2>
              <p className="text-brown/70">Send a request to join this club. The admin will review your request.</p>
              
              <div>
                <label className="block text-sm font-medium text-brown mb-2">
                  Message (optional)
                </label>
                <textarea
                  value={joinMessage}
                  onChange={(e) => setJoinMessage(e.target.value)}
                  placeholder="Tell them why you want to join..."
                  className="input-field h-20 resize-none"
                />
              </div>

              <div className="flex gap-3 justify-end">
                <motion.button
                  onClick={() => setShowJoinModal(false)}
                  className="btn-outline"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Cancel
                </motion.button>
                <motion.button
                  onClick={() => handleJoinClub(selectedClub.id)}
                  className="btn-primary"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Send Request
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default Community;
