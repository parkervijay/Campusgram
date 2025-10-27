import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Mail, 
  GraduationCap, 
  Award, 
  BookOpen, 
  Users, 
  Edit3,
  Save,
  X,
  Plus,
  Trash2,
  Star,
  Calendar,
  MapPin
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/ui/LoadingSpinner';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  branch?: string;
  year?: number;
  cgpa?: number;
  profile?: {
    skills: string[];
    certifications: string[];
    projects: any;
    bio: string;
  };
  clubMemberships?: Array<{
    club: {
      name: string;
    };
    role?: string;
    status: string;
  }>;
  electiveVotes?: Array<{
    elective: {
      name: string;
      code: string;
    };
    vote: string;
  }>;
}

const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: '',
    branch: '',
    year: '',
    cgpa: '',
    bio: '',
    skills: [] as string[],
    certifications: [] as string[],
  });
  const [newSkill, setNewSkill] = useState('');
  const [newCert, setNewCert] = useState('');

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/users/${user?.id}/full`);
      setProfile(response.data);
      setEditData({
        name: response.data.name,
        branch: response.data.branch || '',
        year: response.data.year?.toString() || '',
        cgpa: response.data.cgpa?.toString() || '',
        bio: response.data.profile?.bio || '',
        skills: response.data.profile?.skills || [],
        certifications: response.data.profile?.certifications || [],
      });
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const updateData = {
        name: editData.name,
        branch: editData.branch || undefined,
        year: editData.year ? parseInt(editData.year) : undefined,
        cgpa: editData.cgpa ? parseFloat(editData.cgpa) : undefined,
        bio: editData.bio,
        skills: editData.skills,
        certifications: editData.certifications,
      };

      await axios.put(`${API_BASE_URL}/api/users/${user?.id}`, updateData);
      
      // Update local user state
      updateUser(updateData);
      
      toast.success('Profile updated successfully!');
      setEditing(false);
      fetchProfile();
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to update profile';
      toast.error(message);
    }
  };

  const addSkill = () => {
    if (newSkill.trim() && !editData.skills.includes(newSkill.trim())) {
      setEditData({
        ...editData,
        skills: [...editData.skills, newSkill.trim()]
      });
      setNewSkill('');
    }
  };

  const removeSkill = (skill: string) => {
    setEditData({
      ...editData,
      skills: editData.skills.filter(s => s !== skill)
    });
  };

  const addCertification = () => {
    if (newCert.trim() && !editData.certifications.includes(newCert.trim())) {
      setEditData({
        ...editData,
        certifications: [...editData.certifications, newCert.trim()]
      });
      setNewCert('');
    }
  };

  const removeCertification = (cert: string) => {
    setEditData({
      ...editData,
      certifications: editData.certifications.filter(c => c !== cert)
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12">
        <div className="text-brown/50 text-lg">Profile not found</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-brown">My Profile</h1>
          <p className="text-brown/70 mt-1">Manage your academic and social identity</p>
        </div>
        
        <div className="flex gap-3">
          {editing ? (
            <>
              <motion.button
                onClick={() => setEditing(false)}
                className="btn-outline flex items-center gap-2"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <X className="w-4 h-4" />
                Cancel
              </motion.button>
              <motion.button
                onClick={handleSave}
                className="btn-primary flex items-center gap-2"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Save className="w-4 h-4" />
                Save Changes
              </motion.button>
            </>
          ) : (
            <motion.button
              onClick={() => setEditing(true)}
              className="btn-primary flex items-center gap-2"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Edit3 className="w-4 h-4" />
              Edit Profile
            </motion.button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Profile Card */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card"
          >
            <h2 className="text-xl font-semibold text-brown mb-4 flex items-center gap-2">
              <User className="w-5 h-5" />
              Basic Information
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-brown mb-2">Full Name</label>
                {editing ? (
                  <input
                    type="text"
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    className="input-field"
                  />
                ) : (
                  <p className="text-brown">{profile.name}</p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-brown mb-2">Email</label>
                <p className="text-brown/70">{profile.email}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-brown mb-2">Branch</label>
                {editing ? (
                  <select
                    value={editData.branch}
                    onChange={(e) => setEditData({ ...editData, branch: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select Branch</option>
                    <option value="CSE">Computer Science</option>
                    <option value="ECE">Electronics</option>
                    <option value="ME">Mechanical</option>
                    <option value="CE">Civil</option>
                    <option value="EE">Electrical</option>
                  </select>
                ) : (
                  <p className="text-brown">{profile.branch || 'Not specified'}</p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-brown mb-2">Year</label>
                {editing ? (
                  <select
                    value={editData.year}
                    onChange={(e) => setEditData({ ...editData, year: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select Year</option>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                    <option value="5">5th Year</option>
                  </select>
                ) : (
                  <p className="text-brown">{profile.year ? `Year ${profile.year}` : 'Not specified'}</p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-brown mb-2">CGPA</label>
                {editing ? (
                  <input
                    type="number"
                    value={editData.cgpa}
                    onChange={(e) => setEditData({ ...editData, cgpa: e.target.value })}
                    className="input-field"
                    min="0"
                    max="10"
                    step="0.1"
                  />
                ) : (
                  <p className="text-brown">{profile.cgpa || 'Not specified'}</p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-brown mb-2">Role</label>
                <p className="text-brown/70 capitalize">{profile.role}</p>
              </div>
            </div>
          </motion.div>

          {/* Bio */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card"
          >
            <h2 className="text-xl font-semibold text-brown mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Bio
            </h2>
            
            {editing ? (
              <textarea
                value={editData.bio}
                onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
                className="input-field h-24 resize-none"
                placeholder="Tell us about yourself..."
                maxLength={500}
              />
            ) : (
              <p className="text-brown/70">
                {profile.profile?.bio || 'No bio added yet. Click edit to add one!'}
              </p>
            )}
          </motion.div>

          {/* Skills */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card"
          >
            <h2 className="text-xl font-semibold text-brown mb-4 flex items-center gap-2">
              <Award className="w-5 h-5" />
              Skills
            </h2>
            
            <div className="space-y-4">
              {editing && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    placeholder="Add a skill..."
                    className="input-field flex-1"
                    onKeyPress={(e) => e.key === 'Enter' && addSkill()}
                  />
                  <motion.button
                    onClick={addSkill}
                    className="btn-secondary"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Plus className="w-4 h-4" />
                  </motion.button>
                </div>
              )}
              
              <div className="flex flex-wrap gap-2">
                {(editing ? editData.skills : profile.profile?.skills || []).map((skill, index) => (
                  <motion.span
                    key={index}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="badge bg-accent-purple/10 text-accent-purple border border-accent-purple/20 flex items-center gap-2"
                  >
                    {skill}
                    {editing && (
                      <motion.button
                        onClick={() => removeSkill(skill)}
                        className="hover:text-red-500 transition-colors"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </motion.button>
                    )}
                  </motion.span>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Certifications */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card"
          >
            <h2 className="text-xl font-semibold text-brown mb-4 flex items-center gap-2">
              <GraduationCap className="w-5 h-5" />
              Certifications
            </h2>
            
            <div className="space-y-4">
              {editing && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCert}
                    onChange={(e) => setNewCert(e.target.value)}
                    placeholder="Add a certification..."
                    className="input-field flex-1"
                    onKeyPress={(e) => e.key === 'Enter' && addCertification()}
                  />
                  <motion.button
                    onClick={addCertification}
                    className="btn-secondary"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Plus className="w-4 h-4" />
                  </motion.button>
                </div>
              )}
              
              <div className="space-y-2">
                {(editing ? editData.certifications : profile.profile?.certifications || []).map((cert, index) => (
                  <motion.div
                    key={index}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="flex items-center justify-between p-3 bg-white/50 rounded-xl"
                  >
                    <span className="text-brown">{cert}</span>
                    {editing && (
                      <motion.button
                        onClick={() => removeCertification(cert)}
                        className="p-1 hover:text-red-500 transition-colors"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Club Memberships */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card"
          >
            <h2 className="text-lg font-semibold text-brown mb-4 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Club Memberships
            </h2>
            
            <div className="space-y-3">
              {profile.clubMemberships && profile.clubMemberships.length > 0 ? (
                profile.clubMemberships.map((membership, index) => (
                  <div key={index} className="p-3 bg-white/50 rounded-xl">
                    <div className="font-medium text-brown">{membership.club.name}</div>
                    <div className="text-sm text-brown/60">
                      {membership.role && `${membership.role} • `}
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        membership.status === 'APPROVED' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {membership.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-brown/50 text-sm">No club memberships yet</p>
              )}
            </div>
          </motion.div>

          {/* Elective History */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="card"
          >
            <h2 className="text-lg font-semibold text-brown mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Elective History
            </h2>
            
            <div className="space-y-3">
              {profile.electiveVotes && profile.electiveVotes.length > 0 ? (
                profile.electiveVotes.map((vote, index) => (
                  <div key={index} className="p-3 bg-white/50 rounded-xl">
                    <div className="font-medium text-brown">{vote.elective.name}</div>
                    <div className="text-sm text-brown/60">
                      {vote.elective.code} • 
                      <span className={`ml-2 px-2 py-1 rounded-full text-xs ${
                        vote.vote === 'RECOMMEND' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {vote.vote === 'RECOMMEND' ? 'Recommended' : 'Not Recommended'}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-brown/50 text-sm">No elective votes yet</p>
              )}
            </div>
          </motion.div>

          {/* Quick Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="card"
          >
            <h2 className="text-lg font-semibold text-brown mb-4 flex items-center gap-2">
              <Star className="w-5 h-5" />
              Quick Stats
            </h2>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-brown/70">Skills</span>
                <span className="font-medium text-brown">{profile.profile?.skills.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brown/70">Certifications</span>
                <span className="font-medium text-brown">{profile.profile?.certifications.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brown/70">Club Memberships</span>
                <span className="font-medium text-brown">{profile.clubMemberships?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brown/70">Electives Voted</span>
                <span className="font-medium text-brown">{profile.electiveVotes?.length || 0}</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
