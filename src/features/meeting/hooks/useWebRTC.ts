import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RealtimeChannel } from "@supabase/supabase-js";
import { toast } from "sonner";

interface PeerConnection {
  peerId: string;
  connection: RTCPeerConnection;
  remoteStream: MediaStream | null;
  makingOffer: boolean;
  ignoreOffer: boolean;
  isPolite: boolean;
  connectionStatus: RTCPeerConnectionState;
}

interface SignalingMessage {
  type: "offer" | "answer" | "ice-candidate";
  from: string;
  to: string;
  payload: RTCSessionDescriptionInit | RTCIceCandidateInit;
}

interface UseWebRTCOptions {
  meetingId: string;
  localUserId: string;
  localStream: MediaStream | null;
  onRemoteStream?: (peerId: string, stream: MediaStream) => void;
  onPeerDisconnected?: (peerId: string) => void;
}

// ICE servers for STUN/TURN
const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:global.stun.twilio.com:3478" }, // Backup
  ],
};

/**
 * WebRTC peer connections hook for real audio/video streaming
 * Uses Supabase Realtime for signaling
 */
export function useWebRTC({
  meetingId,
  localUserId,
  localStream,
  onRemoteStream,
  onPeerDisconnected,
}: UseWebRTCOptions) {
  const [peers, setPeers] = useState<Map<string, PeerConnection>>(new Map());
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [isConnecting, setIsConnecting] = useState(false);

  const signalingChannelRef = useRef<RealtimeChannel | null>(null);
  const peersRef = useRef<Map<string, PeerConnection>>(new Map());
  const iceCandidateQueue = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());

  // Keep a ref of localStream to avoid dependency cycles in callbacks
  // UPDATE SYNCHRONOUSLY during render to avoid stale closures in signaling handlers
  const localStreamPropRef = useRef<MediaStream | null>(localStream);
  localStreamPropRef.current = localStream;

  // Create a new peer connection
  const createPeerConnection = useCallback((peerId: string): RTCPeerConnection => {
    console.log(`Creating peer connection for: ${peerId}`);

    const pc = new RTCPeerConnection(ICE_SERVERS);

    // Note: We do NOT add transceivers or tracks here anymore.
    // Callers will add them before creating an offer.
    // Answerers will populate them from the Remote Offer, then add their tracks.

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        signalingChannelRef.current?.send({
          type: "broadcast",
          event: "signaling",
          payload: {
            type: "ice-candidate",
            from: localUserId,
            to: peerId,
            payload: event.candidate.toJSON(),
          } as SignalingMessage,
        });
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log(`[WebRTC] Connection state with ${peerId}: ${pc.connectionState}`);

      setPeers(prev => {
        const updated = new Map(prev);
        const peer = updated.get(peerId);
        if (peer) {
          peer.connectionStatus = pc.connectionState;
        }
        return updated;
      });

      if (pc.connectionState === "failed") {
        console.warn(`[WebRTC] Connection failed for ${peerId}. Will attempt recovery on next signaling event.`);
      }

      if (pc.connectionState === "closed") {
        removePeer(peerId);
        onPeerDisconnected?.(peerId);
      }
    };

    // Handle incoming remote tracks
    pc.ontrack = (event) => {
      console.log(`Received remote track from ${peerId}:`, event.track.kind, event.track.id);

      // Standardizing on event.streams[0] - provided by addTrack(track, stream) on sender side
      const remoteStream = event.streams[0];

      if (remoteStream) {
        setRemoteStreams((prev) => {
          const updated = new Map(prev);
          const existingStream = updated.get(peerId);

          if (existingStream) {
            // Check if track already exists by ID
            const hasTrack = existingStream.getTracks().some(t => t.id === event.track.id);
            if (!hasTrack) {
              console.log(`Adding new track ${event.track.id} to existing stream for ${peerId}`);
              existingStream.addTrack(event.track);

              // ROOT LEVEL FIX: Force a NEW MediaStream reference to trigger React re-renders
              // Some components (like RemoteVideo) only watch the stream object reference.
              const refreshedStream = new MediaStream(existingStream.getTracks());
              updated.set(peerId, refreshedStream);
              onRemoteStream?.(peerId, refreshedStream);
              return updated;
            }
            return prev;
          }

          console.log(`Setting initial remote stream for ${peerId}`);
          updated.set(peerId, remoteStream);
          onRemoteStream?.(peerId, remoteStream);
          return updated;
        });
      }
    };

    return pc;
  }, [localUserId, onRemoteStream, onPeerDisconnected]);

  // Register negotiation handler separately
  const registerNegotiationHandler = useCallback((pc: RTCPeerConnection, peerId: string) => {
    const isPolite = localUserId < peerId;

    pc.onnegotiationneeded = async () => {
      try {
        console.log(`[WebRTC] Negotiation needed for ${peerId}`);
        const peer = peersRef.current.get(peerId);
        if (peer) peer.makingOffer = true;

        await pc.setLocalDescription();

        signalingChannelRef.current?.send({
          type: "broadcast",
          event: "signaling",
          payload: {
            type: "offer",
            from: localUserId,
            to: peerId,
            payload: pc.localDescription,
          } as SignalingMessage,
        });
      } catch (err) {
        console.error(`[WebRTC] Negotiation error for ${peerId}:`, err);
      } finally {
        const peer = peersRef.current.get(peerId);
        if (peer) peer.makingOffer = false;
      }
    };
  }, [localUserId]);

  // Remove a peer connection
  const removePeer = useCallback((peerId: string) => {
    const peer = peersRef.current.get(peerId);
    if (peer) {
      peer.connection.close();
      peersRef.current.delete(peerId);
      iceCandidateQueue.current.delete(peerId);
      setPeers(new Map(peersRef.current));

      setRemoteStreams((prev) => {
        const updated = new Map(prev);
        updated.delete(peerId);
        return updated;
      });
    }
  }, []);

  // Initiate connection to a new peer (caller side)
  const connectToPeer = useCallback(async (peerId: string) => {
    const existingPeer = peersRef.current.get(peerId);
    if (existingPeer) {
      const state = existingPeer.connection.connectionState;
      if (state === "connected" || state === "connecting") {
        console.log(`[WebRTC] Already connected/connecting to ${peerId} (state: ${state})`);
        return;
      }
      console.log(`[WebRTC] Connection to ${peerId} is in ${state} state. Re-initializing...`);
      existingPeer.connection.close();
      peersRef.current.delete(peerId);
    }

    console.log(`[WebRTC] Initiating resilient connection to ${peerId}`);

    const pc = createPeerConnection(peerId);
    const isPolite = localUserId < peerId;

    // Register signaling handlers BEFORE adding tracks
    registerNegotiationHandler(pc, peerId);

    // ROOT LEVEL STABILITY: Standardize M-line order by adding transceivers FIRST
    pc.addTransceiver('audio', { direction: 'sendrecv' });
    pc.addTransceiver('video', { direction: 'sendrecv' });

    // Caller Side: Attach tracks if available
    const currentStream = localStreamPropRef.current;
    if (currentStream) {
      console.log(`[WebRTC] Attaching local tracks to ${peerId}`);
      currentStream.getTracks().forEach(track => {
        const senders = pc.getSenders();
        const sender = senders.find(s => s.track?.kind === track.kind || (!s.track && (s as any).kind === track.kind));
        if (sender) {
          sender.replaceTrack(track);
        } else {
          pc.addTrack(track, currentStream);
        }
      });
    }

    peersRef.current.set(peerId, {
      peerId,
      connection: pc,
      remoteStream: null,
      makingOffer: false,
      ignoreOffer: false,
      isPolite,
      connectionStatus: 'new'
    });
    setPeers(new Map(peersRef.current));
  }, [localUserId, createPeerConnection, registerNegotiationHandler]);

  // Handle incoming signaling message
  const handleSignalingMessage = useCallback(async (message: SignalingMessage) => {
    // Ignore messages not meant for us
    if (message.to !== localUserId) return;

    const { type, from: peerId, payload } = message;

    switch (type) {
      case "offer": {
        console.log(`[WebRTC] Received offer from ${peerId}`);

        let peer = peersRef.current.get(peerId);
        if (!peer || (peer.connection.connectionState === "failed" || peer.connection.connectionState === "disconnected")) {
          if (peer) {
            console.log(`[WebRTC] Cleaning up stale/failed connection to ${peerId} before offer`);
            peer.connection.close();
          }

          const pc = createPeerConnection(peerId);
          const isPolite = localUserId < peerId;

          // Ensure transceivers exist
          pc.addTransceiver('audio', { direction: 'sendrecv' });
          pc.addTransceiver('video', { direction: 'sendrecv' });

          peer = {
            peerId,
            connection: pc,
            remoteStream: null,
            makingOffer: false,
            ignoreOffer: false,
            isPolite,
            connectionStatus: 'new'
          };
          peersRef.current.set(peerId, peer);
          setPeers(new Map(peersRef.current));
          registerNegotiationHandler(pc, peerId);
        }

        const pc = peer.connection;

        try {
          const offerCollision = peer.makingOffer || pc.signalingState !== "stable";
          peer.ignoreOffer = !peer.isPolite && offerCollision;

          if (peer.ignoreOffer) {
            console.log(`[WebRTC] Ignoring offer from ${peerId} (collision & impolite)`);
            return;
          }

          await pc.setRemoteDescription(new RTCSessionDescription(payload as RTCSessionDescriptionInit));

          // Answerer Side: Attach local tracks if not already attached
          const currentStream = localStreamPropRef.current;
          if (currentStream) {
            const senders = pc.getSenders();
            currentStream.getTracks().forEach(track => {
              const sender = senders.find(s => s.track?.kind === track.kind);
              if (sender) {
                sender.replaceTrack(track);
              } else {
                pc.addTrack(track, currentStream);
              }
            });
          }

          await pc.setLocalDescription();

          signalingChannelRef.current?.send({
            type: "broadcast",
            event: "signaling",
            payload: {
              type: "answer",
              from: localUserId,
              to: peerId,
              payload: pc.localDescription,
            } as SignalingMessage,
          });

          // Process queued candidates
          const queued = iceCandidateQueue.current.get(peerId);
          if (queued) {
            for (const candidate of queued) {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            }
            iceCandidateQueue.current.delete(peerId);
          }
        } catch (err) {
          console.error(`[WebRTC] Failed to handle offer from ${peerId}:`, err);
        }
        break;
      }

      case "answer": {
        console.log(`Received answer from ${peerId}`);

        const pc = peersRef.current.get(peerId)?.connection;
        if (pc) {
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(payload as RTCSessionDescriptionInit));

            // Process queued candidates
            const queued = iceCandidateQueue.current.get(peerId);
            if (queued) {
              console.log(`Processing ${queued.length} queued ICE candidates for ${peerId}`);
              for (const candidate of queued) {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
              }
              iceCandidateQueue.current.delete(peerId);
            }
          } catch (err) {
            console.error(`Failed to set remote description from ${peerId}:`, err);
          }
        }
        break;
      }

      case "ice-candidate": {
        const pc = peersRef.current.get(peerId)?.connection;
        if (pc) {
          if (!pc.remoteDescription) {
            // Queue candidate
            console.log(`Queueing ICE candidate for ${peerId} (no remote description)`);
            const currentQueue = iceCandidateQueue.current.get(peerId) || [];
            currentQueue.push(payload as RTCIceCandidateInit);
            iceCandidateQueue.current.set(peerId, currentQueue);
          } else {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(payload as RTCIceCandidateInit));
            } catch (err) {
              console.error(`Failed to add ICE candidate from ${peerId}:`, err);
            }
          }
        }
        break;
      }
    }
  }, [localUserId, createPeerConnection]);

  // Initialize signaling channel
  const initializeSignaling = useCallback(async () => {
    if (signalingChannelRef.current) return;

    setIsConnecting(true);

    const channel = supabase.channel(`webrtc:${meetingId}`);

    channel.on("broadcast", { event: "signaling" }, ({ payload }) => {
      handleSignalingMessage(payload as SignalingMessage);
    });

    // When a new participant joins, they announce themselves
    channel.on("broadcast", { event: "peer-joined" }, ({ payload }) => {
      const { peerId } = payload as { peerId: string };
      if (peerId !== localUserId) {
        // Existing peers initiate connection to new peer
        connectToPeer(peerId);
      }
    });

    channel.on("broadcast", { event: "peer-left" }, ({ payload }) => {
      const { peerId } = payload as { peerId: string };
      removePeer(peerId);
      onPeerDisconnected?.(peerId);
    });

    await channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        console.log("WebRTC signaling channel subscribed");

        // Announce ourselves to existing peers
        channel.send({
          type: "broadcast",
          event: "peer-joined",
          payload: { peerId: localUserId },
        });

        setIsConnecting(false);
      }
    });

    signalingChannelRef.current = channel;
  }, [meetingId, localUserId, handleSignalingMessage, connectToPeer, removePeer, onPeerDisconnected]);

  // Announce leaving
  const announceLeaving = useCallback(() => {
    signalingChannelRef.current?.send({
      type: "broadcast",
      event: "peer-left",
      payload: { peerId: localUserId },
    });
  }, [localUserId]);

  // Replace video track on all peer connections
  const replaceVideoTrack = useCallback(async (newTrack: MediaStreamTrack | null) => {
    console.log("Replacing video track on all peers:", newTrack?.id ?? "null");

    const replacePromises: Promise<void>[] = [];

    peersRef.current.forEach((peer) => {
      // Use transceivers to find the correct sender for video
      const transceivers = peer.connection.getTransceivers();
      const videoTransceiver = transceivers.find(t => t.receiver.track.kind === 'video');
      const sender = videoTransceiver?.sender;

      if (sender) {
        console.log(`Replacing track on peer ${peer.peerId} using transceiver`);
        replacePromises.push(
          sender.replaceTrack(newTrack)
            .then(() => console.log(`Successfully replaced track for peer: ${peer.peerId}`))
            .catch((err) => console.error(`Failed to replace track for peer ${peer.peerId}:`, err))
        );
      } else {
        console.warn(`No video sender found for peer ${peer.peerId}`);
      }
    });

    await Promise.all(replacePromises);
    console.log("Finished replacing video track on all peers");
  }, []);

  // Replace audio track on all peer connections
  const replaceAudioTrack = useCallback(async (newTrack: MediaStreamTrack | null) => {
    console.log("Replacing audio track on all peers:", newTrack?.id ?? "null");

    peersRef.current.forEach((peer) => {
      const transceivers = peer.connection.getTransceivers();
      const audioTransceiver = transceivers.find(t => t.receiver.track.kind === 'audio');
      const sender = audioTransceiver?.sender;

      if (sender) {
        sender.replaceTrack(newTrack)
          .then(() => console.log(`Replaced audio for peer: ${peer.peerId}`))
          .catch((err) => console.error(`Failed to replace audio for peer ${peer.peerId}:`, err));
      }
    });
  }, []);

  // Cleanup all connections
  const cleanup = useCallback(() => {
    announceLeaving();

    peersRef.current.forEach((peer) => {
      peer.connection.close();
    });
    peersRef.current.clear();
    setPeers(new Map());
    setRemoteStreams(new Map());

    if (signalingChannelRef.current) {
      supabase.removeChannel(signalingChannelRef.current);
      signalingChannelRef.current = null;
    }
  }, [announceLeaving]);

  // Update local stream tracks on all peers
  useEffect(() => {
    if (!localStream) return;

    peersRef.current.forEach((peer) => {
      const transceivers = peer.connection.getTransceivers();

      localStream.getTracks().forEach((track) => {
        const transceiver = transceivers.find(t => t.receiver.track.kind === track.kind);
        if (transceiver && transceiver.sender) {
          transceiver.sender.replaceTrack(track).catch(err => console.error("Failed to replace track on stream update", err));
        }
      });
    });
  }, [localStream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return useMemo(() => ({
    peers,
    remoteStreams,
    isConnecting,
    initializeSignaling,
    connectToPeer,
    removePeer,
    cleanup,
    replaceVideoTrack,
    replaceAudioTrack,
  }), [
    peers,
    remoteStreams,
    isConnecting,
    initializeSignaling,
    connectToPeer,
    removePeer,
    cleanup,
    replaceVideoTrack,
    replaceAudioTrack,
  ]);
}
