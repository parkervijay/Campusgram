import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Clock, 
  Plus, 
  Filter,
  Search,
  Star,
  MessageCircle,
  Share2,
  Heart
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/ui/LoadingSpinner';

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
  organizer?: {
    name: string;
  };
}

interface Post {
  id: string;
  title: string;
  content?: string;
  createdAt: string;
  author: {
    name: string;
    year?: number;
    branch?: string;
  };
  club?: {
    name: string;
  };
}

interface Story {
  id: string;
  title: string;
  content?: string;
  createdAt: string;
  expiresAt: string;
  author: {
    name: string;
  };
  club?: {
    name: string;
  };
}

const Campus: React.FC = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'events' | 'posts'>('all');

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  useEffect(() => {
    fetchFeedData();
  }, []);

  const fetchFeedData = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/feed`);
      const { feed, stories: feedStories } = response.data;
      
      const eventsData = feed.filter((item: any) => item.type === 'event');
      const postsData = feed.filter((item: any) => item.type === 'post');
      
      setEvents(eventsData);
      setPosts(postsData);
      setStories(feedStories);
    } catch (error) {
      console.error('Failed to fetch feed data:', error);
      toast.error('Failed to load campus feed');
    } finally {
      setLoading(false);
    }
  };

  const handleEventRegistration = async (eventId: string) => {
    try {
      await axios.post(`${API_BASE_URL}/api/events/${eventId}/register`);
      toast.success('Successfully registered for the event!');
      fetchFeedData(); // Refresh data
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to register for event';
      toast.error(message);
    }
  };

  const filteredFeed = () => {
    const allItems = [
      ...events.map(event => ({ ...event, type: 'event' })),
      ...posts.map(post => ({ ...post, type: 'post' }))
    ];

    let filtered = allItems;

    if (filterType !== 'all') {
      filtered = filtered.filter(item => item.type === filterType);
    }

    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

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
          <h1 className="text-3xl font-bold text-brown">Campus Feed</h1>
          <p className="text-brown/70 mt-1">Stay updated with campus events and announcements</p>
        </div>
        
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create Post
        </motion.button>
      </div>

      {/* Stories Section */}
      {stories.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card"
        >
          <h2 className="text-lg font-semibold text-brown mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-accent-orange" />
            Campus Stories
          </h2>
          <div className="flex gap-4 overflow-x-auto scrollbar-hide">
            {stories.map((story) => (
              <motion.div
                key={story.id}
                whileHover={{ scale: 1.05 }}
                className="flex-shrink-0 w-20 h-20 bg-gradient-to-br from-accent-purple to-accent-orange rounded-2xl flex items-center justify-center text-white font-bold text-lg cursor-pointer"
              >
                {story.author.name.charAt(0)}
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Search and Filter */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-brown/50" />
            <input
              type="text"
              placeholder="Search events and posts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            {['all', 'events', 'posts'].map((type) => (
              <motion.button
                key={type}
                onClick={() => setFilterType(type as any)}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  filterType === type
                    ? 'bg-accent-purple text-white'
                    : 'bg-white/50 text-brown hover:bg-white/70'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Feed Items */}
      <div className="space-y-4">
        {filteredFeed().map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="card-hover"
          >
            {item.type === 'event' ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="w-5 h-5 text-accent-purple" />
                      <span className="text-sm font-medium text-accent-purple">Event</span>
                    </div>
                    <h3 className="text-xl font-semibold text-brown mb-2">{item.title}</h3>
                    {item.description && (
                      <p className="text-brown/70 mb-3">{item.description}</p>
                    )}
                    
                    <div className="flex flex-wrap gap-4 text-sm text-brown/60">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {new Date(item.dateTime).toLocaleDateString()} at {new Date(item.dateTime).toLocaleTimeString()}
                      </div>
                      {item.location && (
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {item.location}
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {item.registeredCount} registered{item.capacity && ` / ${item.capacity}`}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t border-brown/10">
                  <div className="text-sm text-brown/60">
                    Organized by {item.organizerClub?.name || item.organizer?.name}
                  </div>
                  
                  <motion.button
                    onClick={() => handleEventRegistration(item.id)}
                    disabled={item.isFull}
                    className={`px-6 py-2 rounded-xl font-medium transition-colors ${
                      item.isFull
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'btn-primary'
                    }`}
                    whileHover={{ scale: item.isFull ? 1 : 1.05 }}
                    whileTap={{ scale: item.isFull ? 1 : 0.95 }}
                  >
                    {item.isFull ? 'Full' : 'Register'}
                  </motion.button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <MessageCircle className="w-5 h-5 text-accent-orange" />
                      <span className="text-sm font-medium text-accent-orange">Post</span>
                    </div>
                    <h3 className="text-xl font-semibold text-brown mb-2">{item.title}</h3>
                    {item.content && (
                      <p className="text-brown/70 mb-3">{item.content}</p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t border-brown/10">
                  <div className="text-sm text-brown/60">
                    Posted by {item.author.name} {item.author.year && `• Year ${item.author.year}`} {item.author.branch && `• ${item.author.branch}`}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="p-2 rounded-lg hover:bg-brown/10 transition-colors"
                    >
                      <Heart className="w-4 h-4 text-brown/60" />
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="p-2 rounded-lg hover:bg-brown/10 transition-colors"
                    >
                      <Share2 className="w-4 h-4 text-brown/60" />
                    </motion.button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {filteredFeed().length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12"
        >
          <div className="text-brown/50 text-lg">No items found</div>
          <p className="text-brown/40 mt-2">
            {searchQuery ? 'Try adjusting your search terms' : 'Be the first to post something!'}
          </p>
        </motion.div>
      )}
    </div>
  );
};

export default Campus;
