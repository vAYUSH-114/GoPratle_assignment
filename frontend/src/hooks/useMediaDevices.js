import { useCallback, useEffect, useRef, useState } from 'react';
import { getMediaPermissionMessage } from '../utils/errors.js';

export const useMediaDevices = () => {
  const streamRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [hasAudioTrack, setHasAudioTrack] = useState(false);
  const [hasVideoTrack, setHasVideoTrack] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
  }, []);

  const requestMedia = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    stopTracks();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Your browser does not support camera and microphone access.');
      setIsAudioEnabled(false);
      setIsVideoEnabled(false);
      setIsLoading(false);
      return;
    }

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: true,
      });
      streamRef.current = mediaStream;
      setStream(mediaStream);
      const videoTracks = mediaStream.getVideoTracks();
      const audioTracks = mediaStream.getAudioTracks();
      setHasVideoTrack(videoTracks.length > 0);
      setHasAudioTrack(audioTracks.length > 0);
      setIsVideoEnabled(videoTracks.length > 0);
      setIsAudioEnabled(audioTracks.length > 0);
    } catch (err) {
      // Fallback: try audio-only if camera failed
      try {
        const audioOnlyStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = audioOnlyStream;
        setStream(audioOnlyStream);
        setHasAudioTrack(true);
        setHasVideoTrack(false);
        setIsAudioEnabled(true);
        setIsVideoEnabled(false);
        setError('Camera is unavailable or permission was denied. Microphone is ready.');
      } catch (audioErr) {
        setHasAudioTrack(false);
        setHasVideoTrack(false);
        setIsAudioEnabled(false);
        setIsVideoEnabled(false);
        setError(getMediaPermissionMessage(err || audioErr));
      }
    } finally {
      setIsLoading(false);
    }
  }, [stopTracks]);

  const toggleAudio = useCallback(() => {
    if (!streamRef.current) return;
    const tracks = streamRef.current.getAudioTracks();
    if (tracks.length === 0) return;
    const next = !isAudioEnabled;
    tracks.forEach((track) => {
      track.enabled = next;
    });
    setIsAudioEnabled(next);
  }, [isAudioEnabled]);

  const toggleVideo = useCallback(() => {
    if (!streamRef.current) return;
    const tracks = streamRef.current.getVideoTracks();
    if (tracks.length === 0) return;
    const next = !isVideoEnabled;
    tracks.forEach((track) => {
      track.enabled = next;
    });
    setIsVideoEnabled(next);
  }, [isVideoEnabled]);

  useEffect(() => {
    requestMedia();
    return () => stopTracks();
  }, [requestMedia, stopTracks]);

  return {
    stream,
    isAudioEnabled,
    isVideoEnabled,
    hasAudioTrack,
    hasVideoTrack,
    isLoading,
    error,
    toggleAudio,
    toggleVideo,
    retry: requestMedia,
    stopTracks,
  };
};
