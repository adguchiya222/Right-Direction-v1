'use client';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getAvatarUrl, formatTime, apiCall } from '@/lib/utils';
import Link from 'next/link';
import { Heart, MessageCircle, Share2, MoreHorizontal, Trash2, Send } from 'lucide-react';
import LikesModal from './LikesModal';
import CommentsSection from './CommentsSection';
import ShareModal from './ShareModal';

export default function PostCard({ post, onDelete, onUpdate }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(post.user_liked > 0);
  const [likeCount, setLikeCount] = useState(post.like_count || 0);
  const [commentCount, setCommentCount] = useState(post.comment_count || 0);
  const [showComments, setShowComments] = useState(false);
  const [showLikes, setShowLikes] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const toggleLike = async () => {
    const prev = liked;
    setLiked(!prev);
    setLikeCount(c => prev ? c - 1 : c + 1);
    try {
      await apiCall(`/api/posts/${post.id}/like`, { method: 'POST' });
    } catch {
      setLiked(prev);
      setLikeCount(c => prev ? c + 1 : c - 1);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this post?')) return;
    try {
      await apiCall(`/api/posts/${post.id}`, { method: 'DELETE' });
      onDelete?.(post.id);
    } catch {}
  };

  return (
    <div className="bg-white rounded-3xl shadow-md shadow-gray-200/50 border border-gray-100/80 overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {/* Header */}
      <div className="flex items-center justify-between p-5 pb-3">
        <Link href={`/profile/${post.user_id}`} className="flex items-center gap-3 group">
          <div className="relative">
            <img src={getAvatarUrl(post.avatar)} alt="" className="w-11 h-11 rounded-xl object-cover ring-2 ring-gray-100 group-hover:ring-emerald-200 transition-all" />
            {post.role === 'scholar' && (
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-amber-400 rounded-md flex items-center justify-center shadow-sm">
                <span className="text-[10px]">🎓</span>
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <p className="font-bold text-sm text-gray-900 group-hover:text-emerald-700 transition-colors">{post.author_name}</p>
              {post.role === 'scholar' && (
                <span className="text-[10px] font-bold bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded-md">Scholar</span>
              )}
            </div>
            <p className="text-xs text-gray-400">{formatTime(post.created_at)}</p>
          </div>
        </Link>
        
        {user?.id === post.user_id && (
          <div className="relative">
            <button onClick={() => setShowMenu(!showMenu)} className="p-2 rounded-xl hover:bg-gray-50 transition-colors">
              <MoreHorizontal className="w-5 h-5 text-gray-400" />
            </button>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setShowMenu(false)} />
                <div className="absolute right-0 top-10 w-44 bg-white rounded-2xl shadow-xl border border-gray-100 z-40 py-1.5 animate-scale-in">
                  <button onClick={() => { setShowMenu(false); handleDelete(); }}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-red-600 text-sm font-medium hover:bg-red-50 w-full rounded-xl mx-1">
                    <Trash2 className="w-4 h-4" /> Delete Post
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      {post.content && (
        <p className="px-5 pb-3.5 text-gray-800 text-[15px] leading-relaxed whitespace-pre-wrap">{post.content}</p>
      )}

      {/* Image */}
      {post.image_url && (
        <div className="relative mx-5 mb-4 rounded-2xl overflow-hidden">
          <img src={`/api/uploads/${post.image_url}`} alt="" className="w-full max-h-[500px] object-cover" />
        </div>
      )}

      {/* Stats */}
      {(likeCount > 0 || commentCount > 0) && (
        <div className="flex items-center justify-between px-5 py-2 text-xs text-gray-500">
          <button onClick={() => setShowLikes(true)} className="hover:text-emerald-600 transition-colors flex items-center gap-1">
            {likeCount > 0 && (
              <>
                <span className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center"><Heart className="w-3 h-3 text-white fill-current" /></span>
                <span>{likeCount}</span>
              </>
            )}
          </button>
          <button onClick={() => setShowComments(true)} className="hover:text-emerald-600 transition-colors">
            {commentCount > 0 ? `${commentCount} comment${commentCount > 1 ? 's' : ''}` : ''}
          </button>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center border-t border-gray-100 mx-3">
        <button onClick={toggleLike}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold transition-all duration-300 rounded-xl m-1 ${
            liked ? 'text-red-500 bg-red-50/50' : 'text-gray-500 hover:text-red-500 hover:bg-red-50/30'
          }`}>
          <Heart className={`w-5 h-5 transition-transform duration-300 ${liked ? 'fill-current scale-110' : 'hover:scale-110'}`} />
          <span className="hidden sm:inline">{liked ? 'Liked' : 'Like'}</span>
        </button>
        <button onClick={() => setShowComments(!showComments)}
          className="flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-gray-500 hover:text-emerald-600 hover:bg-emerald-50/30 transition-all duration-300 rounded-xl m-1">
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">Comment</span>
        </button>
        <button onClick={() => setShowShare(true)}
          className="flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-gray-500 hover:text-blue-600 hover:bg-blue-50/30 transition-all duration-300 rounded-xl m-1">
          <Share2 className="w-5 h-5" />
          <span className="hidden sm:inline">Share</span>
        </button>
      </div>

      {/* Comments Section */}
      {showComments && <CommentsSection postId={post.id} onCountChange={setCommentCount} />}

      {/* Likes Modal */}
      {showLikes && <LikesModal postId={post.id} onClose={() => setShowLikes(false)} />}

      {/* Share Modal */}
      {showShare && <ShareModal postId={post.id} onClose={() => setShowShare(false)} />}
    </div>
  );
}
