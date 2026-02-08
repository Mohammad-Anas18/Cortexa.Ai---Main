import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { RealtimeChannel } from "@supabase/supabase-js";
import { useWebRTC } from "./useWebRTC";
import { PresenceEvent, PresenceUser } from "@/features/meeting/types/meeting";

export interface RealtimeParticipant {
  id: string;
  sessionId: string;
  userName: string;
  isLocal: boolean;
  isOwner: boolean;
  isMuted: boolean;
  isVideoOn: boolean;
  isSpeaking: boolean;
  isHandRaised: boolean;
  joinedAt: Date;
  avatarUrl?: string;
  remoteStream?: MediaStream | null;
}

export interface WaitingParticipant {
  id: string;
  userName: string;
  joinRequestTime: Date;
}

interface UseRealtimeMeetingOptions {
  meetingId: string;
  userId: string;
  userName: string;
  isHost: boolean;
  waitingRoomEnabled?: boolean;
  onMeetingJoined?: () => void;
  onMeetingLeft?: () => void;
  onParticipantJoined?: (participant: RealtimeParticipant) => void;
  onParticipantLeft?: (participantId: string, userName: string) => void;
  onError?: (error: Error) => void;
}

/**
 * Real-time meeting with WebRTC peer connections for actual audio/video streaming
 * Uses Supabase Realtime for presence + signaling
 */
export function useRealtimeMeetingWebRTC({
  meetingId,
  userId,
  userName,
  isHost,
  waitingRoomEnabled = false,
  onMeetingJoined,
  onMeetingLeft,
  onParticipantJoined,
  onParticipantLeft,
  onError,
}: UseRealtimeMeetingOptions) {
  const [participants, setParticipants] = useState<RealtimeParticipant[]>([]);
  const [localParticipant, setLocalParticipant] = useState<RealtimeParticipant | null>(null);
  const [waitingParticipants, setWaitingParticipants] = useState<WaitingParticipant[]>([]);
  const [activeSpeakerId, setActiveSpeakerId] = useState<string | null>(null);
  const [spotlightedId, setSpotlightedId] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [recentEvents, setRecentEvents] = useState<PresenceEvent[]>([]);

  // State for triggering re-renders when streams change
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);

  // Callbacks for WebRTC events - stabilized with useCallback to prevent infinite loops
  const onRemoteStream = useCallback((peerId: string, stream: MediaStream) => {
    console.log(`Received remote stream from ${peerId}`);
    setParticipants((prev) =>
      prev.map((p) =>
        p.id === peerId ? { ...p, remoteStream: stream } : p
      )
    );
  }, []);

  const onPeerDisconnected = useCallback((peerId: string) => {
    console.log(`Peer disconnected: ${peerId}`);
  }, []);

  // WebRTC for actual audio/video
  const webrtc = useWebRTC({
    meetingId,
    localUserId: userId,
    localStream: localStream,
    onRemoteStream,
    onPeerDisconnected,
  });

  // Setup audio analysis for speaking detection
  const setupAudioAnalysis = useCallback((stream: MediaStream) => {
    try {
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);

      analyser.fftSize = 256;
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const checkAudioLevel = () => {
        if (!analyserRef.current) return;

        analyserRef.current.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        const isSpeaking = average > 30;

        setLocalParticipant((prev) => {
          if (!prev || prev.isSpeaking === isSpeaking) return prev;
          return { ...prev, isSpeaking };
        });

        if (isSpeaking) {
          setActiveSpeakerId(userId);
        }

        animationFrameRef.current = requestAnimationFrame(checkAudioLevel);
      };

      checkAudioLevel();
    } catch (err) {
      console.warn("Audio analysis not available:", err);
    }
  }, [userId]);

  // Track presence state
  const trackPresence = useCallback(async (state: Partial<RealtimeParticipant>) => {
    if (!channelRef.current || !localParticipant) return;

    await channelRef.current.track({
      id: userId,
      userName,
      isHost,
      isMuted: state.isMuted ?? localParticipant.isMuted,
      isVideoOn: state.isVideoOn ?? localParticipant.isVideoOn,
      isSpeaking: state.isSpeaking ?? localParticipant.isSpeaking,
      isHandRaised: state.isHandRaised ?? localParticipant.isHandRaised,
      joinedAt: localParticipant.joinedAt.toISOString(),
    });
  }, [userId, userName, isHost, localParticipant]);

  // Join meeting
  const joinMeeting = useCallback(async (overrideUserName?: string) => {
    if (isJoining || isJoined) return;
    setIsJoining(true);
    setError(null);

    // Use overrideUserName if provided (fixes stale closure issue)
    const effectiveUserName = overrideUserName || userName;

    try {
      // Request camera and microphone
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user"
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      localStreamRef.current = stream;
      setLocalStream(stream); // Trigger React re-render for video element

      // Create local participant
      const local: RealtimeParticipant = {
        id: userId,
        sessionId: `session-${userId}-${Date.now()}`,
        userName: effectiveUserName,
        isLocal: true,
        isOwner: isHost,
        isMuted: false,
        isVideoOn: true,
        isSpeaking: false,
        isHandRaised: false,
        joinedAt: new Date(),
      };

      setLocalParticipant(local);
      setParticipants([local]);

      // Setup audio analysis
      setupAudioAnalysis(stream);

      // Subscribe to presence channel
      const channel = supabase.channel(`meeting:${meetingId}`, {
        config: { presence: { key: userId } },
      });

      channel
        .on("presence", { event: "sync" }, () => {
          const presenceState = channel.presenceState();

          const remoteParticipants: RealtimeParticipant[] = [];

          Object.entries(presenceState).forEach(([key, presences]) => {
            if (key === userId) return;

            const presence = (presences as any[])[0];
            if (presence) {
              // Get remote stream if available
              const existingStream = webrtc.remoteStreams.get(presence.id);

              remoteParticipants.push({
                id: presence.id,
                sessionId: `session-${presence.id}`,
                userName: presence.userName,
                isLocal: false,
                isOwner: presence.isHost,
                isMuted: presence.isMuted,
                isVideoOn: presence.isVideoOn,
                isSpeaking: presence.isSpeaking,
                isHandRaised: presence.isHandRaised,
                joinedAt: new Date(presence.joinedAt),
                remoteStream: existingStream || null,
              });
            }
          });

          setParticipants((prev) => {
            const localP = prev.find((p) => p.isLocal);
            return localP ? [localP, ...remoteParticipants] : remoteParticipants;
          });
        })
        .on("presence", { event: "join" }, ({ key, newPresences }) => {
          const presence = (newPresences as any[])[0];
          if (presence && presence.id !== userId) {
            const newParticipant: RealtimeParticipant = {
              id: presence.id,
              sessionId: `session-${presence.id}`,
              userName: presence.userName,
              isLocal: false,
              isOwner: presence.isHost,
              isMuted: presence.isMuted,
              isVideoOn: presence.isVideoOn,
              isSpeaking: false,
              isHandRaised: presence.isHandRaised,
              joinedAt: new Date(presence.joinedAt),
            };

            onParticipantJoined?.(newParticipant);

            // Add join event for notifications
            setRecentEvents((prev) => [
              {
                type: "join" as const,
                user: {
                  id: presence.id,
                  userName: presence.userName,
                  avatarUrl: presence.avatarUrl,
                },
                timestamp: new Date(),
              },
              ...prev,
            ].slice(0, 10));
          }
        })
        .on("presence", { event: "leave" }, ({ key, leftPresences }) => {
          const presence = (leftPresences as any[])[0];
          if (presence && presence.id !== userId) {
            // Stateful Leave Detection: Check if any presences remain for this user
            const currentPresenceState = channel.presenceState();
            const remainingSessions = currentPresenceState[key] || [];

            if (remainingSessions.length === 0) {
              console.log(`[Presence] User ${presence.userName} has truly left (all sessions closed)`);
              onParticipantLeft?.(presence.id, presence.userName);

              // Add leave event for notifications
              setRecentEvents((prev) => [
                {
                  type: "leave" as const,
                  user: {
                    id: presence.id,
                    userName: presence.userName,
                    avatarUrl: presence.avatarUrl,
                  },
                  timestamp: new Date(),
                },
                ...prev,
              ].slice(0, 10));
            } else {
              console.log(
                `[Presence] User ${presence.userName} disconnected a session, but ${remainingSessions.length} sessions remain.`
              );
            }
          }
        });

      // Broadcast event handlers
      channel.on("broadcast", { event: "mute_participant" }, ({ payload }) => {
        if ((payload as any).participantId === userId) {
          const audioTrack = localStreamRef.current?.getAudioTracks()[0];
          if (audioTrack) {
            audioTrack.enabled = false;
            setLocalParticipant((prev) => prev ? { ...prev, isMuted: true } : null);
            setParticipants((prev) => prev.map((p) => p.isLocal ? { ...p, isMuted: true } : p));
            toast.info("You were muted by the host");
          }
        }
      });

      channel.on("broadcast", { event: "mute_all" }, () => {
        if (!isHost) {
          const audioTrack = localStreamRef.current?.getAudioTracks()[0];
          if (audioTrack) {
            audioTrack.enabled = false;
            setLocalParticipant((prev) => prev ? { ...prev, isMuted: true } : null);
            setParticipants((prev) => prev.map((p) => p.isLocal ? { ...p, isMuted: true } : p));
            toast.info("You were muted by the host");
          }
        }
      });

      channel.on("broadcast", { event: "lower_all_hands" }, () => {
        setLocalParticipant((prev) => prev ? { ...prev, isHandRaised: false } : null);
        setParticipants((prev) => prev.map((p) => ({ ...p, isHandRaised: false })));
      });

      channel.on("broadcast", { event: "remove_participant" }, ({ payload }) => {
        if ((payload as any).participantId === userId) {
          toast.error("You were removed from the meeting");
          leaveMeeting();
        }
      });

      await channel.subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            id: userId,
            userName: effectiveUserName,
            isHost,
            isMuted: false,
            isVideoOn: true,
            isSpeaking: false,
            isHandRaised: false,
            joinedAt: new Date().toISOString(),
          });

          // Initialize WebRTC signaling
          await webrtc.initializeSignaling();
        }
      });

      channelRef.current = channel;

      setIsJoined(true);
      setIsJoining(false);
      onMeetingJoined?.();

    } catch (err) {
      console.error("Failed to join meeting:", err);
      const error = err instanceof Error ? err : new Error("Failed to access camera/microphone");
      setError(error);
      setIsJoining(false);
      onError?.(error);
    }
  }, [meetingId, userId, userName, isHost, isJoining, isJoined, setupAudioAnalysis, webrtc.initializeSignaling, onMeetingJoined, onParticipantJoined, onParticipantLeft, onError]);

  // Leave meeting
  const leaveMeeting = useCallback(async () => {
    // Cleanup WebRTC
    webrtc.cleanup();

    // Unsubscribe from presence
    if (channelRef.current) {
      await supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    // Stop tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }

    // Stop audio analysis
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }

    setIsJoined(false);
    setIsScreenSharing(false);
    setParticipants([]);
    setLocalParticipant(null);
    setSpotlightedId(null);
    onMeetingLeft?.();
  }, [webrtc, onMeetingLeft]);

  // Toggle microphone
  const toggleMicrophone = useCallback(async () => {
    if (!localStreamRef.current) return;

    const audioTrack = localStreamRef.current.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      const newMuted = !audioTrack.enabled;

      setLocalParticipant((prev) => {
        if (!prev) return null;
        trackPresence({ isMuted: newMuted });
        return { ...prev, isMuted: newMuted };
      });

      setParticipants((prev) =>
        prev.map((p) => p.isLocal ? { ...p, isMuted: newMuted } : p)
      );
    }
  }, [trackPresence]);

  // Toggle camera - full track.stop() / new stream acquisition pattern
  const toggleCamera = useCallback(async () => {
    const currentVideoOn = localParticipant?.isVideoOn ?? true;

    if (currentVideoOn) {
      // === TURNING CAMERA OFF ===
      // Stop the track to release hardware (turns off camera light)
      const videoTrack = localStreamRef.current?.getVideoTracks()[0];
      if (videoTrack) {
        console.log("Stopping video track:", videoTrack.id);
        videoTrack.stop();

        // Remove stopped track from stream
        localStreamRef.current?.removeTrack(videoTrack);
      }

      // Update state
      setLocalParticipant((prev) => {
        if (!prev) return null;
        trackPresence({ isVideoOn: false });
        return { ...prev, isVideoOn: false };
      });

      setParticipants((prev) =>
        prev.map((p) => p.isLocal ? { ...p, isVideoOn: false } : p)
      );

      // Replace track with null on all peer connections
      webrtc.replaceVideoTrack(null);

      // Force React to re-render by setting a new stream reference
      // (without the video track, it may show placeholder)
      setLocalStream(localStreamRef.current);

      console.log("Camera turned OFF - track stopped");
    } else {
      // === TURNING CAMERA ON ===
      // Acquire a fresh video stream
      try {
        console.log("Acquiring new video stream...");
        const newVideoStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: "user"
          }
        });

        const newVideoTrack = newVideoStream.getVideoTracks()[0];
        console.log("Acquired new video track:", newVideoTrack.id, "stream:", newVideoStream.id);

        // Create a NEW MediaStream with existing audio + new video
        // This is necessary because React won't detect addTrack() on existing stream
        const existingAudioTrack = localStreamRef.current?.getAudioTracks()[0];
        const newCombinedStream = new MediaStream();

        if (existingAudioTrack) {
          newCombinedStream.addTrack(existingAudioTrack);
        }
        newCombinedStream.addTrack(newVideoTrack);

        // Update refs
        localStreamRef.current = newCombinedStream;

        // Update state to trigger re-render (THIS IS THE FIX)
        setLocalStream(newCombinedStream);
        console.log("Set new combined stream for video element:", newCombinedStream.id);

        // Update participant state
        setLocalParticipant((prev) => {
          if (!prev) return null;
          trackPresence({ isVideoOn: true });
          return { ...prev, isVideoOn: true };
        });

        setParticipants((prev) =>
          prev.map((p) => p.isLocal ? { ...p, isVideoOn: true } : p)
        );

        // Replace track on all peer connections (THE CRITICAL FIX)
        webrtc.replaceVideoTrack(newVideoTrack);

        console.log("Camera turned ON - new track acquired and replaced on peers");
      } catch (err) {
        console.error("Failed to acquire new video stream:", err);
        toast.error("Failed to turn on camera. Please check permissions.");
      }
    }
  }, [localParticipant?.isVideoOn, webrtc, trackPresence]);

  // Screen sharing
  const startScreenShare = useCallback(async () => {
    if (isScreenSharing) return;

    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" } as MediaTrackConstraints,
        audio: true,
      });

      screenStreamRef.current = screenStream;
      setIsScreenSharing(true);
      setScreenStream(screenStream); // Update state

      // Send screen share to peers
      const screenTrack = screenStream.getVideoTracks()[0];
      if (screenTrack) {
        webrtc.replaceVideoTrack(screenTrack);
      }

      screenTrack.onended = () => {
        stopScreenShare();
      };

      toast.success("Screen sharing started");
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error("Screen share error:", err);
        toast.error("Failed to share screen");
      }
    }
  }, [isScreenSharing, webrtc]);

  const stopScreenShare = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
    }

    // Revert to camera track if video is on
    if (localParticipant?.isVideoOn && localStreamRef.current) {
      const cameraTrack = localStreamRef.current.getVideoTracks()[0];
      if (cameraTrack) {
        webrtc.replaceVideoTrack(cameraTrack);
      }
    } else {
      // If camera was off, just clear the track
      webrtc.replaceVideoTrack(null);
    }

    setIsScreenSharing(false);
    toast.info("Screen sharing stopped");
  }, [localParticipant?.isVideoOn, webrtc]);

  // Raise hand
  const toggleRaiseHand = useCallback(() => {
    setLocalParticipant((prev) => {
      if (!prev) return null;
      const newRaised = !prev.isHandRaised;
      if (newRaised) toast.info("Hand raised");
      trackPresence({ isHandRaised: newRaised });
      return { ...prev, isHandRaised: newRaised };
    });

    setParticipants((prev) =>
      prev.map((p) => p.isLocal ? { ...p, isHandRaised: !p.isHandRaised } : p)
    );
  }, [trackPresence]);

  // Host controls
  const lowerAllHands = useCallback(() => {
    if (!isHost) return;
    channelRef.current?.send({
      type: "broadcast",
      event: "lower_all_hands",
      payload: {},
    });
    setParticipants((prev) => prev.map((p) => ({ ...p, isHandRaised: false })));
    setLocalParticipant((prev) => prev ? { ...prev, isHandRaised: false } : null);
    toast.info("All hands lowered");
  }, [isHost]);

  const muteParticipant = useCallback((participantId: string) => {
    if (!isHost) return;
    channelRef.current?.send({
      type: "broadcast",
      event: "mute_participant",
      payload: { participantId },
    });
    const participant = participants.find((p) => p.id === participantId);
    if (participant) toast.info(`${participant.userName} was muted`);
  }, [isHost, participants]);

  const muteAll = useCallback(() => {
    if (!isHost) return;
    channelRef.current?.send({
      type: "broadcast",
      event: "mute_all",
      payload: {},
    });
    toast.info("All participants muted");
  }, [isHost]);

  const removeParticipant = useCallback((participantId: string) => {
    if (!isHost) return;
    const participant = participants.find((p) => p.id === participantId);
    if (participant && !participant.isLocal) {
      channelRef.current?.send({
        type: "broadcast",
        event: "remove_participant",
        payload: { participantId },
      });
      setParticipants((prev) => prev.filter((p) => p.id !== participantId));
      onParticipantLeft?.(participantId, participant.userName);
      toast.info(`${participant.userName} was removed from the meeting`);
    }
  }, [isHost, participants, onParticipantLeft]);

  const setSpotlight = useCallback((participantId: string | null) => {
    setSpotlightedId(participantId);
    if (participantId) {
      const participant = participants.find((p) => p.id === participantId);
      if (participant) toast.info(`Spotlighting ${participant.userName}`);
    }
  }, [participants]);

  // Waiting room stubs
  const admitParticipant = useCallback((_id: string) => { }, []);
  const denyParticipant = useCallback((_id: string) => { }, []);
  const admitAll = useCallback(() => { }, []);
  const denyAll = useCallback(() => { }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Sort participants
  const sortedParticipants = [...participants].sort((a, b) => {
    if (a.isHandRaised && !b.isHandRaised) return -1;
    if (!a.isHandRaised && b.isHandRaised) return 1;
    if (a.isSpeaking && !b.isSpeaking) return -1;
    if (!a.isSpeaking && b.isSpeaking) return 1;
    return a.joinedAt.getTime() - b.joinedAt.getTime();
  });

  return {
    participants: sortedParticipants,
    localParticipant,
    waitingParticipants,
    activeSpeakerId,
    spotlightedId,
    isJoining,
    isJoined,
    isScreenSharing,
    roomUrl: `${window.location.origin}/meeting/${meetingId}`,
    error,
    callObject: null,
    localStream, // Changed from localStreamRef.current to state variable
    screenStream, // Changed from screenStreamRef.current to state variable
    remoteStreams: webrtc.remoteStreams,
    recentEvents,

    joinMeeting,
    leaveMeeting,
    toggleMicrophone,
    toggleCamera,
    startScreenShare,
    stopScreenShare,
    toggleRaiseHand,
    lowerAllHands,
    muteParticipant,
    muteAll,
    removeParticipant,
    setSpotlight,
    admitParticipant,
    denyParticipant,
    admitAll,
    denyAll,
  };
}
