import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  BookOpen, 
  Users, 
  TrendingUp, 
  Filter,
  Search,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Star,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/ui/LoadingSpinner';

interface Elective {
  id: string;
  code: string;
  name: string;
  department: string;
  description?: string;
  voteStats: {
    totalVotes: number;
    recommendCount: number;
    notRecommendCount: number;
    recommendation: 'RECOMMENDED' | 'MIXED' | 'NOT_RECOMMENDED';
    recommendPercentage: number;
  };
  votes: Array<{
    vote: 'RECOMMEND' | 'NOT_RECOMMEND';
    tip?: string;
    user: {
      name: string;
      year?: number;
    };
  }>;
}

const Electives: React.FC = () => {
  const [electives, setElectives] = useState<Elective[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRecommendation, setFilterRecommendation] = useState<'all' | 'RECOMMENDED' | 'MIXED' | 'NOT_RECOMMENDED'>('all');
  const [selectedElective, setSelectedElective] = useState<Elective | null>(null);
  const [showVoteModal, setShowVoteModal] = useState(false);
  const [voteData, setVoteData] = useState({
    vote: 'RECOMMEND' as 'RECOMMEND' | 'NOT_RECOMMEND',
    tip: ''
  });

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  useEffect(() => {
    fetchElectives();
  }, []);

  const fetchElectives = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/electives`);
      setElectives(response.data);
    } catch (error) {
      console.error('Failed to fetch electives:', error);
      toast.error('Failed to load electives');
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async () => {
    if (!selectedElective) return;

    try {
      await axios.post(`${API_BASE_URL}/api/electives/${selectedElective.id}/vote`, voteData);
      toast.success('Vote submitted successfully!');
      setShowVoteModal(false);
      fetchElectives(); // Refresh data
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to submit vote';
      toast.error(message);
    }
  };

  const getRecommendationBadge = (recommendation: string) => {
    switch (recommendation) {
      case 'RECOMMENDED':
        return (
          <span className="badge-recommend flex items-center gap-1">
            <CheckCircle className="w-4 h-4" />
            Recommended
          </span>
        );
      case 'NOT_RECOMMENDED':
        return (
          <span className="badge-not-recommend flex items-center gap-1">
            <XCircle className="w-4 h-4" />
            Not Recommended
          </span>
        );
      default:
        return (
          <span className="badge-mixed flex items-center gap-1">
            <AlertCircle className="w-4 h-4" />
            Mixed
          </span>
        );
    }
  };

  const filteredElectives = electives.filter(elective => {
    const matchesSearch = elective.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         elective.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         elective.department.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilter = filterRecommendation === 'all' || 
                         elective.voteStats.recommendation === filterRecommendation;
    
    return matchesSearch && matchesFilter;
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
          <h1 className="text-3xl font-bold text-brown">Electives</h1>
          <p className="text-brown/70 mt-1">Choose your courses wisely with peer insights</p>
        </div>
        
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="btn-secondary flex items-center gap-2"
        >
          <Star className="w-4 h-4" />
          AI Advisor
        </motion.button>
      </div>

      {/* Search and Filter */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-brown/50" />
            <input
              type="text"
              placeholder="Search electives by name, code, or department..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            {['all', 'RECOMMENDED', 'MIXED', 'NOT_RECOMMENDED'].map((filter) => (
              <motion.button
                key={filter}
                onClick={() => setFilterRecommendation(filter as any)}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  filterRecommendation === filter
                    ? 'bg-accent-purple text-white'
                    : 'bg-white/50 text-brown hover:bg-white/70'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {filter === 'all' ? 'All' : filter.charAt(0) + filter.slice(1).toLowerCase()}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Electives Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredElectives.map((elective, index) => (
          <motion.div
            key={elective.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="card-hover cursor-pointer"
            onClick={() => {
              setSelectedElective(elective);
              setShowVoteModal(true);
            }}
          >
            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <BookOpen className="w-5 h-5 text-accent-purple" />
                    <span className="text-sm font-medium text-accent-purple">{elective.department}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-brown mb-1">{elective.name}</h3>
                  <p className="text-sm text-brown/60">{elective.code}</p>
                </div>
                {getRecommendationBadge(elective.voteStats.recommendation)}
              </div>

              {/* Description */}
              {elective.description && (
                <p className="text-brown/70 text-sm line-clamp-2">{elective.description}</p>
              )}

              {/* Vote Stats */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-brown/60">Vote Summary</span>
                  <span className="font-medium text-brown">
                    {elective.voteStats.recommendPercentage}% recommend
                  </span>
                </div>
                
                <div className="flex gap-2">
                  <div className="flex-1 bg-green-100 rounded-full h-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${elective.voteStats.recommendPercentage}%` }}
                    />
                  </div>
                  <div className="flex-1 bg-red-100 rounded-full h-2">
                    <div 
                      className="bg-red-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${100 - elective.voteStats.recommendPercentage}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-brown/60">
                  <span>{elective.voteStats.recommendCount} recommend</span>
                  <span>{elective.voteStats.notRecommendCount} don't recommend</span>
                </div>
              </div>

              {/* Tips Preview */}
              {elective.votes.filter(v => v.tip).length > 0 && (
                <div className="pt-3 border-t border-brown/10">
                  <div className="flex items-center gap-2 text-sm text-brown/60 mb-2">
                    <MessageSquare className="w-4 h-4" />
                    Recent Tips
                  </div>
                  <div className="space-y-1">
                    {elective.votes
                      .filter(v => v.tip)
                      .slice(0, 2)
                      .map((vote, idx) => (
                        <p key={idx} className="text-xs text-brown/70 line-clamp-1">
                          "{vote.tip}"
                        </p>
                      ))}
                  </div>
                </div>
              )}

              {/* Action Button */}
              <motion.button
                className="w-full btn-outline text-sm py-2"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedElective(elective);
                  setShowVoteModal(true);
                }}
              >
                Vote & View Details
              </motion.button>
            </div>
          </motion.div>
        ))}
      </div>

      {filteredElectives.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12"
        >
          <div className="text-brown/50 text-lg">No electives found</div>
          <p className="text-brown/40 mt-2">
            {searchQuery ? 'Try adjusting your search terms' : 'No electives match your current filters'}
          </p>
        </motion.div>
      )}

      {/* Vote Modal */}
      {showVoteModal && selectedElective && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setShowVoteModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-cream rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-brown">{selectedElective.name}</h2>
                  <p className="text-brown/60">{selectedElective.code} • {selectedElective.department}</p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowVoteModal(false)}
                  className="p-2 rounded-lg hover:bg-brown/10 transition-colors"
                >
                  <XCircle className="w-6 h-6 text-brown/60" />
                </motion.button>
              </div>

              {/* Current Stats */}
              <div className="card">
                <h3 className="font-semibold text-brown mb-3">Current Vote Summary</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-brown/70">Recommendation</span>
                    {getRecommendationBadge(selectedElective.voteStats.recommendation)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-brown/70">Total Votes</span>
                    <span className="font-medium text-brown">{selectedElective.voteStats.totalVotes}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-brown/70">Recommend Percentage</span>
                    <span className="font-medium text-brown">{selectedElective.voteStats.recommendPercentage}%</span>
                  </div>
                </div>
              </div>

              {/* Vote Form */}
              <div className="card">
                <h3 className="font-semibold text-brown mb-4">Cast Your Vote</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brown mb-3">Do you recommend this elective?</label>
                    <div className="flex gap-4">
                      <motion.button
                        onClick={() => setVoteData({ ...voteData, vote: 'RECOMMEND' })}
                        className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition-colors ${
                          voteData.vote === 'RECOMMEND'
                            ? 'bg-green-100 text-green-800 border-2 border-green-300'
                            : 'bg-white/50 text-brown border-2 border-brown/20 hover:bg-green-50'
                        }`}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <ThumbsUp className="w-5 h-5" />
                        Recommend
                      </motion.button>
                      
                      <motion.button
                        onClick={() => setVoteData({ ...voteData, vote: 'NOT_RECOMMEND' })}
                        className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition-colors ${
                          voteData.vote === 'NOT_RECOMMEND'
                            ? 'bg-red-100 text-red-800 border-2 border-red-300'
                            : 'bg-white/50 text-brown border-2 border-brown/20 hover:bg-red-50'
                        }`}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <ThumbsDown className="w-5 h-5" />
                        Not Recommend
                      </motion.button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="tip" className="block text-sm font-medium text-brown mb-2">
                      Share a tip (optional)
                    </label>
                    <textarea
                      id="tip"
                      value={voteData.tip}
                      onChange={(e) => setVoteData({ ...voteData, tip: e.target.value })}
                      placeholder="Share your experience or advice about this elective..."
                      className="input-field h-24 resize-none"
                      maxLength={200}
                    />
                    <div className="text-xs text-brown/60 mt-1">
                      {voteData.tip.length}/200 characters
                    </div>
                  </div>
                </div>
              </div>

              {/* All Tips */}
              {selectedElective.votes.filter(v => v.tip).length > 0 && (
                <div className="card">
                  <h3 className="font-semibold text-brown mb-4">Student Tips</h3>
                  <div className="space-y-3">
                    {selectedElective.votes
                      .filter(v => v.tip)
                      .map((vote, idx) => (
                        <div key={idx} className="p-3 bg-white/50 rounded-xl">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-sm font-medium text-brown">{vote.user.name}</span>
                            <span className="text-xs text-brown/60">Year {vote.user.year}</span>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              vote.vote === 'RECOMMEND' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {vote.vote === 'RECOMMEND' ? 'Recommends' : 'Doesn\'t recommend'}
                            </span>
                          </div>
                          <p className="text-sm text-brown/70">"{vote.tip}"</p>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 justify-end">
                <motion.button
                  onClick={() => setShowVoteModal(false)}
                  className="btn-outline"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Cancel
                </motion.button>
                <motion.button
                  onClick={handleVote}
                  className="btn-primary"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Submit Vote
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default Electives;
