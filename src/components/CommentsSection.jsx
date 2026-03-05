'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { apiCall, getAvatarUrl, formatTime } from '@/lib/utils';
import { Send, Heart, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import Link from 'next/link';

function Comment({ comment, postId, onReply }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(comment.user_liked > 0);
  const [likeCount, setLikeCount] = useState(comment.like_count || 0);
  const [showReplies, setShowReplies] = useState(false);
  const [replies, setReplies] = useState([]);
  const [loadingReplies, setLoadingReplies] = useState(false);

  const toggleLike = async () => {
    const prev = liked;
    setLiked(!prev);
    setLikeCount(c => prev ? c - 1 : c + 1);
    try {
      await apiCall(`/api/posts/${postId}/comments/${comment.id}/like`, { method: 'POST' });
    } catch {
      setLiked(prev);
      setLikeCount(c => prev ? c + 1 : c - 1);
    }
  };

  const loadReplies = async () => {
    if (showReplies) { setShowReplies(false); return; }
    setLoadingReplies(true);
    try {
      const data = await apiCall(`/api/posts/${postId}/comments?parent_id=${comment.id}`);
      setReplies(data);
      setShowReplies(true);
    } catch {}
    setLoadingReplies(false);
  };

  return (
    <div className="group">
      <div className="flex gap-2.5">
        <Link href={`/profile/${comment.user_id}`}>
          <img src={getAvatarUrl(comment.avatar)} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="bg-gray-50 rounded-2xl rounded-tl-sm px-3 py-2">
            <Link href={`/profile/${comment.user_id}`} className="font-semibold text-xs text-gray-900 hover:underline">
              {comment.commenter_name}
            </Link>
            <p className="text-sm text-gray-700 mt-0.5 whitespace-pre-wrap">{comment.content}</p>
          </div>
          <div className="flex items-center gap-3 mt-1 px-1">
            <span className="text-[10px] text-gray-400">{formatTime(comment.created_at)}</span>
            <button onClick={toggleLike} className={`text-[10px] font-semibold ${liked ? 'text-red-500' : 'text-gray-400 hover:text-red-400'}`}>
              {likeCount > 0 ? `${likeCount} ` : ''}Like
            </button>
            <button onClick={() => onReply(comment)} className="text-[10px] font-semibold text-gray-400 hover:text-primary-500">Reply</button>
          </div>

          {/* Replies toggle */}
          {comment.reply_count > 0 && (
            <button onClick={loadReplies} className="flex items-center gap-1 mt-1 text-xs text-primary-600 font-medium hover:underline px-1">
              {loadingReplies ? <Loader2 className="w-3 h-3 animate-spin" /> : showReplies ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              {showReplies ? 'Hide' : `View ${comment.reply_count}`} repl{comment.reply_count === 1 ? 'y' : 'ies'}
            </button>
          )}

          {/* Replies */}
          {showReplies && (
            <div className="mt-2 ml-2 space-y-2 border-l-2 border-gray-100 pl-3">
              {replies.map(r => (
                <div key={r.id} className="flex gap-2">
                  <Link href={`/profile/${r.user_id}`}>
                    <img src={getAvatarUrl(r.avatar)} alt="" className="w-6 h-6 rounded-full object-cover" />
                  </Link>
                  <div className="flex-1">
                    <div className="bg-gray-50 rounded-xl px-2.5 py-1.5">
                      <Link href={`/profile/${r.user_id}`} className="font-semibold text-[11px] text-gray-900 hover:underline">{r.commenter_name}</Link>
                      <p className="text-xs text-gray-700">{r.content}</p>
                    </div>
                    <span className="text-[10px] text-gray-400 ml-1">{formatTime(r.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CommentsSection({ postId, onCountChange }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    apiCall(`/api/posts/${postId}/comments`)
      .then(data => { setComments(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [postId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const body = { content: text };
      if (replyTo) body.parent_id = replyTo.id;
      const comment = await apiCall(`/api/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      if (replyTo) {
        // Refresh to show reply
        const data = await apiCall(`/api/posts/${postId}/comments`);
        setComments(data);
      } else {
        setComments(prev => [comment, ...prev]);
      }
      onCountChange?.(prev => (typeof prev === 'number' ? prev + 1 : 1));
      setText('');
      setReplyTo(null);
    } catch {}
    setSending(false);
  };

  return (
    <div className="border-t border-gray-100">
      {/* Comment input */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 p-3">
        <img src={getAvatarUrl(user?.avatar)} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
        <div className="flex-1 relative">
          {replyTo && (
            <div className="text-xs text-primary-600 mb-1 flex items-center gap-1">
              Replying to <span className="font-semibold">{replyTo.commenter_name}</span>
              <button onClick={() => setReplyTo(null)} className="text-gray-400 hover:text-gray-600 ml-1">&times;</button>
            </div>
          )}
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={replyTo ? 'Write a reply...' : 'Write a comment...'}
            className="w-full bg-gray-50 rounded-full px-4 py-2 text-sm outline-none focus:bg-gray-100 transition-colors"
          />
        </div>
        <button type="submit" disabled={!text.trim() || sending}
          className="p-2 rounded-full bg-primary-500 text-white disabled:opacity-40 hover:bg-primary-600 transition-colors">
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* Comments list */}
      <div className="px-4 pb-4 space-y-3 max-h-80 overflow-y-auto">
        {loading ? (
          <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>
        ) : comments.length === 0 ? (
          <p className="text-center text-gray-400 text-xs py-3">No comments yet — be the first!</p>
        ) : (
          comments.map(c => (
            <Comment key={c.id} comment={c} postId={postId} onReply={setReplyTo} />
          ))
        )}
      </div>
    </div>
  );
}
