import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { getAuth } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "../config/firebase";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    {
      urls: [
        "stun:stun1.l.google.com:19302",
        "stun:stun2.l.google.com:19302",
      ],
    },
  ],
  iceCandidatePoolSize: 10,
};

export default function CallPage() {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const isVolunteerRef = useRef(false);
  const callStartTimeRef = useRef<number | null>(null);

  const [status, setStatus] = useState("Connecting to call...");
  const [error, setError] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");

  useEffect(() => {
    if (!requestId || requestId === "null") {
      setError("Invalid call ID.");
      return;
    }

    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) {
      setError("You are not signed in.");
      return;
    }

    let isCancelled = false;
    const unsubs: Array<() => void> = [];

    const requestDocRef = doc(db, "assistanceRequests", requestId);
    const callDocRef = doc(db, "assistanceRequests", requestId, "webrtc", "call");
    const offerCandidatesCol = collection(callDocRef, "offerCandidates");
    const answerCandidatesCol = collection(callDocRef, "answerCandidates");

    const startCall = async () => {
      try {
        // 1. Check participant role and request status
        const reqSnap = await getDoc(requestDocRef);
        const reqData = reqSnap.data();

        if (!reqData || ["completed", "cancelled", "expired"].includes(reqData.status)) {
          setStatus("This call has already ended.");
          return;
        }

        if (reqData.acceptedAt instanceof Timestamp) {
          callStartTimeRef.current = reqData.acceptedAt.toMillis();
        } else {
          callStartTimeRef.current = Date.now();
        }

        const isVolunteer = reqData.volunteerId === user.uid;
        isVolunteerRef.current = isVolunteer;

        // 2. Request camera and microphone (fallback to audio-only if camera is unavailable/in use)
        let localStream: MediaStream;
        try {
          localStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode },
            audio: true,
          });
        } catch {
          localStream = await navigator.mediaDevices.getUserMedia({
            video: false,
            audio: true,
          });
          setCamOn(false);
          setStatus("Camera unavailable. Connected with audio only.");
        }

        if (isCancelled) {
          localStream.getTracks().forEach((t) => t.stop());
          return;
        }

        localStreamRef.current = localStream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = localStream;
        }

        // 3. Setup WebRTC peer connection
        const pc = new RTCPeerConnection(ICE_SERVERS);
        pcRef.current = pc;

        const remoteStream = new MediaStream();
        remoteStreamRef.current = remoteStream;
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
        }
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
        }

        localStream.getTracks().forEach((track) => {
          pc.addTrack(track, localStream);
        });

        pc.ontrack = (event) => {
          event.streams[0]?.getTracks().forEach((track) => {
            remoteStream.addTrack(track);
          });
          setStatus("Participant connected.");
        };

        pc.onconnectionstatechange = () => {
          if (pc.connectionState === "connected") {
            setStatus("You are in the call.");
            if (!callStartTimeRef.current) {
              callStartTimeRef.current = Date.now();
            }
          } else if (
            pc.connectionState === "disconnected" ||
            pc.connectionState === "failed"
          ) {
            setStatus("Connection lost. Attempting to reconnect or end the call.");
          }
        };

        // 4. Firestore signaling
        if (isVolunteer) {
          pc.onicecandidate = (event) => {
            if (event.candidate) {
              addDoc(offerCandidatesCol, event.candidate.toJSON());
            }
          };

          const offerDescription = await pc.createOffer();
          await pc.setLocalDescription(offerDescription);

          await setDoc(callDocRef, {
            offer: {
              sdp: offerDescription.sdp,
              type: offerDescription.type,
            },
          });

          setStatus("Waiting for the other participant to join...");

          const unsubAnswer = onSnapshot(callDocRef, async (snapshot) => {
            const data = snapshot.data();
            if (!pc.currentRemoteDescription && data?.answer) {
              const answerDescription = new RTCSessionDescription(data.answer);
              await pc.setRemoteDescription(answerDescription);
            }
          });
          unsubs.push(unsubAnswer);

          const unsubAnswerCandidates = onSnapshot(
            answerCandidatesCol,
            (snapshot) => {
              snapshot.docChanges().forEach(async (change) => {
                if (change.type === "added") {
                  const candidate = new RTCIceCandidate(change.doc.data());
                  await pc.addIceCandidate(candidate);
                }
              });
            }
          );
          unsubs.push(unsubAnswerCandidates);
        } else {
          pc.onicecandidate = (event) => {
            if (event.candidate) {
              addDoc(answerCandidatesCol, event.candidate.toJSON());
            }
          };

          setStatus("Waiting for volunteer...");

          const unsubOffer = onSnapshot(callDocRef, async (snapshot) => {
            const data = snapshot.data();
            if (!pc.currentRemoteDescription && data?.offer) {
              await pc.setRemoteDescription(
                new RTCSessionDescription(data.offer)
              );

              const answerDescription = await pc.createAnswer();
              await pc.setLocalDescription(answerDescription);

              await updateDoc(callDocRef, {
                answer: {
                  type: answerDescription.type,
                  sdp: answerDescription.sdp,
                },
              });
            }
          });
          unsubs.push(unsubOffer);

          const unsubOfferCandidates = onSnapshot(
            offerCandidatesCol,
            (snapshot) => {
              snapshot.docChanges().forEach(async (change) => {
                if (change.type === "added") {
                  const candidate = new RTCIceCandidate(change.doc.data());
                  await pc.addIceCandidate(candidate);
                }
              });
            }
          );
          unsubs.push(unsubOfferCandidates);
        }
      } catch (err) {
        console.error(err);
        if (err instanceof Error && err.name === "NotAllowedError") {
          setError("Could not access camera or microphone. Please check browser permissions.");
        } else {
          setError(
            err instanceof Error ? err.message : "An error occurred while starting the call."
          );
        }
      }
    };

    startCall();

    const unsubReq = onSnapshot(requestDocRef, (snap) => {
      const data = snap.data();
      if (!data || ["completed", "cancelled", "expired"].includes(data.status)) {
        setStatus("Call ended.");
      }
    });
    unsubs.push(unsubReq);

    return () => {
      isCancelled = true;
      unsubs.forEach((u) => u());
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      pcRef.current?.close();
      pcRef.current = null;
    };
  }, [requestId]);

  const toggleMic = () => {
    const next = !micOn;
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = next;
    });
    setMicOn(next);
  };

  const toggleCam = () => {
    const next = !camOn;
    localStreamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = next;
    });
    setCamOn(next);
  };

  const switchCamera = async () => {
    const nextMode = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextMode);

    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextMode },
        audio: false,
      });
      const newVideoTrack = newStream.getVideoTracks()[0];
      if (!newVideoTrack) return;

      const sender = pcRef.current
        ?.getSenders()
        .find((s) => s.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(newVideoTrack);
      }

      const oldStream = localStreamRef.current;
      if (oldStream) {
        oldStream.getVideoTracks().forEach((t) => {
          t.stop();
          oldStream.removeTrack(t);
        });
        oldStream.addTrack(newVideoTrack);
      }
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = oldStream ?? newStream;
      }
    } catch (err) {
      console.error("Failed to switch camera:", err);
      setError("Unable to switch camera on this device.");
    }
  };

  const endCall = async () => {
    try {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      pcRef.current?.close();
      pcRef.current = null;

      if (requestId && requestId !== "null") {
        const durationSeconds = callStartTimeRef.current
          ? Math.max(0, Math.round((Date.now() - callStartTimeRef.current) / 1000))
          : 0;

        await updateDoc(doc(db, "assistanceRequests", requestId), {
          status: "completed",
          endedAt: serverTimestamp(),
          durationSeconds,
        });
      }
    } catch (err) {
      console.error("Failed to end call:", err);
    } finally {
      navigate(isVolunteerRef.current ? "/dashboard" : "/");
    }
  };

  return (
    <main
      style={{ padding: "16px", maxWidth: "900px", margin: "0 auto" }}
      aria-labelledby="call-heading"
    >
      <h1 id="call-heading">Video call</h1>

      <p role="status" aria-live="polite">
        {status}
      </p>

      {error && (
        <p role="alert" style={{ color: "#b91c1c", fontWeight: "bold" }}>
          {error}
        </p>
      )}

      <div style={{ display: "grid", gap: "12px", marginTop: "12px" }}>
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          aria-label="Remote participant video feed"
          style={{ width: "100%", background: "#000", borderRadius: "8px" }}
        />
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          aria-label="Your video preview"
          style={{ width: "180px", background: "#222", borderRadius: "8px" }}
        />
        <audio ref={remoteAudioRef} autoPlay />
      </div>

      <div
        role="group"
        aria-label="Call controls"
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          marginTop: "16px",
        }}
      >
        <button
          type="button"
          className="btn btn-outline"
          onClick={toggleMic}
          aria-pressed={!micOn}
        >
          {micOn ? "Turn microphone off" : "Turn microphone on"}
        </button>

        <button
          type="button"
          className="btn btn-outline"
          onClick={toggleCam}
          aria-pressed={!camOn}
        >
          {camOn ? "Turn camera off" : "Turn camera on"}
        </button>

        <button
          type="button"
          className="btn btn-outline"
          onClick={switchCamera}
        >
          Switch camera
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={endCall}
        >
          End call
        </button>
      </div>
    </main>
  );
}