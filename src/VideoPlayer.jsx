
import { useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  ThumbsUp,
  Share2,
  Download,
  MoreHorizontal,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./VideoPlayer.css";

let youtubeApiPromise;

function loadYouTubeAPI() {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (!youtubeApiPromise) {
    youtubeApiPromise = new Promise((resolve) => {
      const previousCallback = window.onYouTubeIframeAPIReady;

      window.onYouTubeIframeAPIReady = () => {
        previousCallback?.();
        resolve(window.YT);
      };

      if (!document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      )) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(script);
      }
    });
  }

  return youtubeApiPromise;
}

const SAMPLE_VIDEO =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

export default function VideoPlayer({ video, onClose }) {
  const [liked, setLiked] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const videoRef = useRef(null);
  const youtubePlayerRef = useRef(null);
  const playerContainerRef = useRef(null);
  const userIdRef = useRef(null);
  const youtubeSaveIntervalRef = useRef(null);
  const lastSavedRef = useRef(0);

  const title = video?.title || "Welcome to NoobTube";
  const channel = video?.channel || "NoobTube Studio";
  const views = video?.views || "Demo video";

  const videoUrl =
    video?.video_url || video?.src || SAMPLE_VIDEO;

  const youtubeVideoId =
    video?.video_id ||
    (videoUrl.includes("youtube.com/watch")
      ? new URL(videoUrl).searchParams.get("v")
      : videoUrl.includes("youtu.be/")
        ? videoUrl.split("youtu.be/")[1].split("?")[0]
        : null);

  const isYouTubeVideo = Boolean(
    youtubeVideoId && youtubeVideoId.length === 11
  );

  const description =
    video?.description ||
    "Welcome to NoobTube! Discover videos, creativity and entertainment.";

  // Get signed-in user's ID
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error("Could not get user session:", error.message);
        return;
      }

      userIdRef.current = data.session?.user?.id || null;
    });

    return () => {
      mounted = false;
    };
  }, []);



  // Initialize the official YouTube player
  useEffect(() => {
    if (!isYouTubeVideo) return;

    let cancelled = false;
    let player = null;

    loadYouTubeAPI()
      .then((YT) => {
        if (cancelled || !playerContainerRef.current) return;

        player = new YT.Player(playerContainerRef.current, {
          events: {
            onReady: (event) => {
              youtubePlayerRef.current = event.target;
              console.log("YouTube player ready:", youtubeVideoId);
            },

            onStateChange: (event) => {
              if (event.data === YT.PlayerState.PLAYING) {
                if (youtubeSaveIntervalRef.current) {
                  clearInterval(youtubeSaveIntervalRef.current);
                }

                youtubeSaveIntervalRef.current = setInterval(() => {
                  saveProgress();
                }, 10000);
              }

              if (
                event.data === YT.PlayerState.PAUSED ||
                event.data === YT.PlayerState.ENDED
              ) {
                if (youtubeSaveIntervalRef.current) {
                  clearInterval(youtubeSaveIntervalRef.current);
                  youtubeSaveIntervalRef.current = null;
                }

                saveProgress(true);
              }
            },
          },
        });
      })
      .catch((error) => {
        console.error("YouTube player initialization failed:", error);
      });

    return () => {
      cancelled = true;

      if (youtubeSaveIntervalRef.current) {
        clearInterval(youtubeSaveIntervalRef.current);
        youtubeSaveIntervalRef.current = null;
      }

      if (player) {
        player.destroy();
      }

      youtubePlayerRef.current = null;
    };
  }, [isYouTubeVideo, youtubeVideoId]);



// Save watch progress to Supabase
async function saveProgress(force = false) {
  const player = videoRef.current;
  const youtubePlayer = youtubePlayerRef.current;

  if (!isYouTubeVideo && !player) return;

  let currentTime = 0;
  let duration = 0;

  if (isYouTubeVideo && youtubePlayer) {
    try {
      currentTime = Math.floor(youtubePlayer.getCurrentTime() || 0);
      duration = Math.floor(youtubePlayer.getDuration() || 0);
    } catch (error) {
      console.error("Could not read YouTube playback progress:", error);
    }
  } else if (!isYouTubeVideo && player) {
    currentTime = Math.floor(player.currentTime || 0);

    duration = Number.isFinite(player.duration)
      ? Math.floor(player.duration)
      : 0;
  }

  if (!force && currentTime - lastSavedRef.current < 10) {
    return;
  }

  let userId = userIdRef.current;

  if (!userId) {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      console.error("Session error:", error.message);
      return;
    }

    userId = data.session?.user?.id;
    userIdRef.current = userId || null;
  }

  if (!userId) return;

  const videoId = String(
    video?.id || video?.video_id || title
  );

  const { error } = await supabase
    .from("watch_history")
    .upsert(
      {
        user_id: userId,
        video_id: videoId,
        title,
        channel,
        video_url: videoUrl,
        thumbnail_url: video?.image || null,
        progress_seconds: currentTime,
        duration_seconds: duration,
        last_watched_at: new Date().toISOString(),
      },
      {
        onConflict: "user_id,video_id",
      }
    );

  if (error) {
    console.error("Watch history save failed:", error.message);
  } else {
    lastSavedRef.current = currentTime;
    console.log("Watch history saved:", title, currentTime);
  }
}

  // Save when leaving the player
  async function handleClose() {
    await saveProgress(true);
    onClose();
  }

  return (
    <div className="watch-page">
      <header className="watch-header">
        <button className="watch-back" onClick={handleClose}>
          <ArrowLeft size={20} />
          <span>Back to NoobTube</span>
        </button>

        <div className="watch-brand">
          <span className="watch-brand-icon">▶</span>
          Noob<span>Tube</span>
        </div>
      </header>

      <main className="watch-layout">
        <section className="watch-main">
          <div className="player-frame">
            {isYouTubeVideo ? (
              <iframe

                ref={playerContainerRef}
                className="video-element"
                src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}?autoplay=1&rel=0&enablejsapi=1`}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <video
                ref={videoRef}
                className="video-element"
                src={videoUrl}
                poster={video?.image}
                controls
                playsInline
                preload="metadata"
                onTimeUpdate={() => saveProgress()}
                onPause={() => saveProgress(true)}
                onEnded={() => saveProgress(true)}
              >
                Your browser does not support HTML video.
              </video>
            )}
          </div>

          <div className="watch-details">
            <h1>{title}</h1>

            <div className="watch-stats">
              {views} · NoobTube video
            </div>

            <div className="watch-actions">
              <div className="channel-details">
                <div className="watch-avatar">
                  {channel.charAt(0).toUpperCase()}
                </div>

                <div className="channel-name">
                  <strong>{channel}</strong>
                  <span>NoobTube creator</span>
                </div>

                <button
                  className={`subscribe-button ${
                    subscribed ? "subscribed" : ""
                  }`}
                  onClick={() => setSubscribed(!subscribed)}
                >
                  {subscribed ? "Subscribed" : "Subscribe"}
                </button>
              </div>

              <div className="action-buttons">
                <button
                  className={
                    liked ? "action-button liked" : "action-button"
                  }
                  onClick={() => setLiked(!liked)}
                >
                  <ThumbsUp size={17} />
                  {liked ? "Liked" : "Like"}
                </button>

                <button
                  className="action-button"
                  onClick={() =>
                    navigator.clipboard?.writeText(window.location.href)
                  }
                >
                  <Share2 size={17} />
                  Share
                </button>

                <button className="action-button">
                  <Download size={17} />
                  Save
                </button>

                <button className="action-button more-action">
                  <MoreHorizontal size={19} />
                </button>
              </div>
            </div>

            <div className="video-description">
              <strong>{views}</strong>
              <p>{description}</p>

              {video?.credit && (
                <p className="video-credit">{video.credit}</p>
              )}
            </div>
          </div>
        </section>

        <aside className="watch-sidebar">
          <h2>Up next</h2>

          <div className="up-next-card">
            <div className="up-next-placeholder">▶</div>

            <div>
              <strong>More videos coming soon</strong>
              <p>Discover more on NoobTube</p>
            </div>
          </div>

          <div className="player-note">
            <CheckCircle2 size={17} />
            <span>You're watching on NoobTube</span>
          </div>
        </aside>
      </main>
    </div>
  );
}
