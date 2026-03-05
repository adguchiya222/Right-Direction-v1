'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useSocket } from '@/context/SocketContext';
import { useAuth } from '@/context/AuthContext';
import { getAvatarUrl } from '@/lib/utils';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, X } from 'lucide-react';

export default function VideoCall() {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [callState, setCallState] = useState('idle'); // idle, calling, incoming, connected
  const [remoteUser, setRemoteUser] = useState(null);
  const [isVideo, setIsVideo] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerRef = useRef(null);
  const streamRef = useRef(null);

  const cleanup = useCallback(() => {
    if (peerRef.current) { peerRef.current.destroy(); peerRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    setCallState('idle');
    setRemoteUser(null);
  }, []);

  useEffect(() => {
    if (!socket) return;

    // allow other UI to request an outgoing call via a window event
    const startCallHandler = async (e) => {
      const { to, callType, remoteUser: ru } = e?.detail || {};
      if (!to) return;
      console.debug('[VideoCall] startCallHandler ->', { to, callType, ru });
      setRemoteUser(ru || { id: to, name: 'User' });
      setIsVideo(callType === 'video');
      setCallState('calling');

      try {
        const SimplePeer = (await import('simple-peer')).default;
        const stream = await navigator.mediaDevices.getUserMedia({ video: callType === 'video', audio: true });
        streamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        const peer = new SimplePeer({ initiator: true, stream, trickle: true });
        peerRef.current = peer;

        let offerSent = false;
        peer.on('signal', data => {
          if (!offerSent) {
            offerSent = true;
            console.debug('[VideoCall] emit call:initiate ->', to, { type: data?.type });
            // initial SDP -> tell callee
            socket.emit('call:initiate', { to, callType, signal: data });
          } else {
            // subsequent signals (ICE candidates)
            socket.emit('call:ice-candidate', { to, candidate: data });
          }
        });

        peer.on('stream', remoteStream => { if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream; });
        peer.on('close', cleanup);
        peer.on('error', cleanup);
      } catch (err) {
        console.error('[VideoCall] startCallHandler error', err);
        cleanup();
      }
    };

    window.addEventListener('rd:start-call', startCallHandler);

    // callee receives incoming offer
    socket.on('call:incoming', ({ from, fromUser, callType, signal }) => {
      console.debug('[VideoCall] call:incoming received ->', { from, callType, hasSignal: !!signal });
      setRemoteUser({ id: from, name: fromUser?.name || 'User', signal });
      setIsVideo(callType === 'video');
      setCallState('incoming');
    });

    // initiator receives answer / additional signals from callee
    socket.on('call:accepted', ({ from, signal }) => {
      console.debug('[VideoCall] call:accepted received ->', { from, sigType: signal?.type });
      if (peerRef.current) {
        peerRef.current.signal(signal);
        setCallState('connected');
      }
    });

    // fallback: server may forward candidate-like signals here
    socket.on('call:ice-candidate', ({ candidate }) => {
      console.debug('[VideoCall] call:ice-candidate received hasCandidate=', !!candidate);
      if (peerRef.current) peerRef.current.signal(candidate);
    });

    socket.on('call:ended', cleanup);
    socket.on('call:rejected', cleanup);

    return () => {
      window.removeEventListener('rd:start-call', startCallHandler);
      socket.off('call:incoming');
      socket.off('call:accepted');
      socket.off('call:ice-candidate');
      socket.off('call:ended');
      socket.off('call:rejected');
    };
  }, [socket, isVideo, cleanup]);

  const acceptCall = async () => {
    if (!remoteUser) return;
    try {
      const SimplePeer = (await import('simple-peer')).default;
      const stream = await navigator.mediaDevices.getUserMedia({ video: isVideo, audio: true });
      streamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const peer = new SimplePeer({ initiator: false, stream, trickle: true });
      peerRef.current = peer;

      // any signal from callee (answer + candidates) should be forwarded to initiator
      peer.on('signal', data => {
        socket.emit('call:accept', { to: remoteUser.id, signal: data });
      });
      peer.on('stream', remoteStream => { if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream; });
      peer.on('close', cleanup);
      peer.on('error', cleanup);

      // immediately feed the incoming offer (remoteUser.signal)
      if (remoteUser?.signal) peer.signal(remoteUser.signal);
      setCallState('connected');
    } catch (err) { cleanup(); }
  };

  const rejectCall = () => {
    socket?.emit('call:reject', { to: remoteUser?.id });
    cleanup();
  };

  const endCall = () => {
    socket?.emit('call:end', { to: remoteUser?.id });
    cleanup();
  };

  const toggleMute = () => {
    if (streamRef.current) {
      const track = streamRef.current.getAudioTracks()[0];
      if (track) { track.enabled = !track.enabled; setIsMuted(!track.enabled); }
    }
  };

  const toggleVideo = () => {
    if (streamRef.current) {
      const track = streamRef.current.getVideoTracks()[0];
      if (track) { track.enabled = !track.enabled; setIsVideoOff(!track.enabled); }
    }
  };

  // Outgoing call UI
  if (callState === 'calling') {
    return (
      <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center">
        <div className="bg-white rounded-3xl p-6 text-center max-w-sm mx-4 animate-fade-in">
          <img src={getAvatarUrl(remoteUser?.avatar)} alt="" className="w-16 h-16 rounded-full mx-auto mb-3 object-cover border-4 border-primary-100" />
          <h3 className="font-bold text-lg text-gray-900">Calling {remoteUser?.name || 'user'}…</h3>
          <p className="text-gray-500 text-sm mt-1 mb-6">{isVideo ? 'Video' : 'Voice'} call — waiting for answer</p>
          <div className="flex justify-center gap-6">
            <button onClick={endCall} className="w-14 h-14 bg-red-500 rounded-full flex items-center justify-center text-white shadow-lg hover:bg-red-600">
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Incoming call UI
  if (callState === 'incoming') {
    return (
      <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center">
        <div className="bg-white rounded-3xl p-8 text-center max-w-sm mx-4 animate-fade-in">
          <img src={getAvatarUrl(remoteUser?.avatar)} alt="" className="w-20 h-20 rounded-full mx-auto mb-4 object-cover border-4 border-primary-200" />
          <h3 className="font-bold text-lg text-gray-900">{remoteUser?.name}</h3>
          <p className="text-gray-500 text-sm mt-1 mb-6">Incoming {isVideo ? 'video' : 'voice'} call...</p>
          <div className="flex justify-center gap-6">
            <button onClick={rejectCall} className="w-14 h-14 bg-red-500 rounded-full flex items-center justify-center text-white shadow-lg hover:bg-red-600">
              <PhoneOff className="w-6 h-6" />
            </button>
            <button onClick={acceptCall} className="w-14 h-14 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg hover:bg-green-600 animate-pulse">
              {isVideo ? <Video className="w-6 h-6" /> : <Phone className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Connected call UI
  if (callState === 'connected') {
    return (
      <div className="fixed inset-0 z-[100] bg-gray-900 flex flex-col">
        {/* Remote video */}
        <div className="flex-1 relative">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          {/* Local video pip */}
          <div className="absolute top-4 right-4 w-32 h-44 sm:w-40 sm:h-56 rounded-2xl overflow-hidden shadow-xl border-2 border-white/20">
            <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          </div>
          {/* Name */}
          <div className="absolute top-4 left-4 bg-black/40 px-4 py-2 rounded-full backdrop-blur-sm">
            <p className="text-white text-sm font-medium">{remoteUser?.name}</p>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-gray-900/90 backdrop-blur-lg p-6 flex items-center justify-center gap-4 safe-area-bottom">
          <button onClick={toggleMute}
            className={`w-12 h-12 rounded-full flex items-center justify-center ${isMuted ? 'bg-red-500 text-white' : 'bg-white/20 text-white'}`}>
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          {isVideo && (
            <button onClick={toggleVideo}
              className={`w-12 h-12 rounded-full flex items-center justify-center ${isVideoOff ? 'bg-red-500 text-white' : 'bg-white/20 text-white'}`}>
              {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
            </button>
          )}
          <button onClick={endCall} className="w-14 h-14 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600">
            <PhoneOff className="w-6 h-6" />
          </button>
        </div>
      </div>
    );
  }

  return null; // idle state shows nothing
}
