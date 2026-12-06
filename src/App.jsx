
import { useState, useEffect } from "react";
import {
  Home,
  Compass,
  PlaySquare,
  Clock,
  ThumbsUp,
  History,
  Flame,
  Search,
  Bell,
  Plus,
  Menu,
  MoreVertical,
  Play,
  Film,
  Music2,
  Gamepad2,
  Trophy,
  Podcast,
  LogOut,
} from "lucide-react";

import "./App.css";
import VideoPlayer from "./VideoPlayer";
import Auth from "./Auth";
import { supabase } from "./lib/supabase";
import { searchYouTube } from "./lib/youtube";


const videos = [
  {
    title: "Exploring the future of technology",
    channel: "Tech Vision",
    views: "125K views",
    time: "2 days ago",
    duration: "12:45",
    category: "Technology",
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=640",
  },
  {
    title: "Beautiful landscapes around the world",
    channel: "Travel Diaries",
    views: "89K views",
    time: "1 week ago",
    duration: "18:20",
    category: "Travel",
    image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=640",
  },
  {
    title: "Building something amazing with code",
    channel: "Code Studio",
    views: "54K views",
    time: "3 days ago",
    duration: "24:10",
    category: "Technology",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=640",
  },
  {
    title: "The art of making great music",
    channel: "Sound Space",
    views: "210K views",
    time: "5 days ago",
    duration: "09:32",
    category: "Music",
    image: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=640",
  },
  {
    title: "A peaceful escape into nature",
    channel: "Earth Focus",
    views: "76K views",
    time: "1 day ago",
    duration: "15:08",
    category: "Nature",
    image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=640",
  },
  {
    title: "Inside the world of gaming",
    channel: "Game Central",
    views: "340K views",
    time: "6 days ago",
    duration: "21:17",
    category: "Gaming",
    image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=640",
  },
];


const youtubeCategoryIds = {
  Music: "10",
  Gaming: "20",
  Technology: "28",
  Sports: "17",
  Education: "27",
  Movies: "1",
  News: "25",
  Travel: "19",
  Comedy: "23",
};

const categories = [
  "All",
  "Music",
  "Gaming",
  "Technology",
  "Sports",
  "Education",
  "Movies",
  "News",
  "Travel",
  "Comedy",
];

// Cache YouTube search results to reduce API requests
const youtubeSearchCache = new Map();

function App() {
  // Authentication state
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Homepage state
  const [activeCategory, setActiveCategory] = useState("All");
  const [youtubeVideos, setYoutubeVideos] = useState([]);
  const [youtubeLoading, setYoutubeLoading] = useState(false);
  const [youtubeError, setYoutubeError] = useState("");
  const [search, setSearch] = useState("");
  const [activeNav, setActiveNav] = useState("Home");
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [watchHistory, setWatchHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  // Playlist state
const [playlists, setPlaylists] = useState([]);
const [playlistsLoading, setPlaylistsLoading] = useState(false);
const [playlistError, setPlaylistError] = useState("");
const [selectedPlaylist, setSelectedPlaylist] = useState(null);
const [playlistVideos, setPlaylistVideos] = useState([]);
const [playlistVideosLoading, setPlaylistVideosLoading] = useState(false);
const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
const [newPlaylistName, setNewPlaylistName] = useState("");
const [newPlaylistDescription, setNewPlaylistDescription] = useState("");
const [videoToAddToPlaylist, setVideoToAddToPlaylist] = useState(null);
const [addingToPlaylist, setAddingToPlaylist] = useState(false);
  // Listen for login and logout changes
  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        console.error("Session error:", error.message);
      }

      setSession(data?.session ?? null);
      setAuthLoading(false);
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

// Load watch history from Supabase
useEffect(() => {
  if (!session?.user?.id) return;

  async function loadWatchHistory() {
    setHistoryLoading(true);
    setHistoryError("");

    const { data, error } = await supabase
      .from("watch_history")
      .select("*")
      .eq("user_id", session.user.id)
      .order("last_watched_at", { ascending: false });

    if (error) {
      console.error("History loading failed:", error.message);
      setHistoryError("Could not load watch history.");
    } else {
      setWatchHistory(data || []);
    }

    setHistoryLoading(false);
  }

  loadWatchHistory();
}, [session]);

// Load playlists from Supabase
useEffect(() => {
  if (!session?.user?.id) return;

  async function loadPlaylists() {
    setPlaylistsLoading(true);
    setPlaylistError("");

    const { data, error } = await supabase
      .from("playlists")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Playlist loading failed:", error.message);
      setPlaylistError("Could not load your playlists.");
    } else {
      setPlaylists(data || []);
    }

    setPlaylistsLoading(false);
  }

  loadPlaylists();
}, [session]);

// Load videos when a playlist is opened
useEffect(() => {
 if (!selectedPlaylist?.id || !session?.user?.id) {
  setPlaylistVideos([]);
  return;
}

  async function loadPlaylistVideos() {
    setPlaylistVideosLoading(true);

    const { data, error } = await supabase
      .from("playlist_videos")
      .select("*")
      .eq("playlist_id", selectedPlaylist.id)
      .eq("user_id", session.user.id)
      .order("position", { ascending: true });

    if (error) {
      console.error("Playlist videos loading failed:", error.message);
      setPlaylistError("Could not load videos in this playlist.");
    } else {
      setPlaylistVideos(data || []);
    }

    setPlaylistVideosLoading(false);
  }

  loadPlaylistVideos();
}, [selectedPlaylist, session]);



  // Load real YouTube videos with debounce and caching
  useEffect(() => {
    if (!session?.user?.id) return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      const cleanSearch = search.trim();
      const cacheKey = `${activeCategory}:${cleanSearch.toLowerCase()}`;

      // Use cached results when available
      if (youtubeSearchCache.has(cacheKey)) {
        setYoutubeVideos(youtubeSearchCache.get(cacheKey));
        setYoutubeError("");
        setYoutubeLoading(false);
        return;
      }

      setYoutubeLoading(true);
      setYoutubeError("");

      try {
        const result = await searchYouTube({
          query: cleanSearch,
          categoryId: youtubeCategoryIds[activeCategory],
          maxResults: 20,
        });

        const formattedVideos = (result.items || []).map((item) => ({
          id: item.id.videoId,
          video_id: item.id.videoId,
          title: item.snippet.title,
          channel: item.snippet.channelTitle,
          views: "YouTube video",
          time: new Date(item.snippet.publishedAt).toLocaleDateString(),
          duration: "",
          category: activeCategory,
          image:
            item.snippet.thumbnails.high?.url ||
            item.snippet.thumbnails.medium?.url,
          video_url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
        }));

        youtubeSearchCache.set(cacheKey, formattedVideos);

        if (!cancelled) {
          setYoutubeVideos(formattedVideos);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("YouTube loading failed:", error);
          setYoutubeError(error.message);
        }
      } finally {
        if (!cancelled) {
          setYoutubeLoading(false);
        }
      }
    }, 600);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [session, search, activeCategory]);



// Filter real YouTube videos
const filteredVideos = youtubeVideos.filter((video) => {
  const matchesCategory =
    activeCategory === "All" || video.category === activeCategory;

  const matchesSearch =
    video.title.toLowerCase().includes(search.toLowerCase()) ||
    video.channel.toLowerCase().includes(search.toLowerCase());

  return matchesCategory && matchesSearch;
});


async function removeHistoryItem(id) {
  const { error } = await supabase
    .from("watch_history")
    .delete()
    .eq("id", id)
    .eq("user_id", session.user.id);

  if (error) {
    console.error("Could not remove history item:", error.message);
    setHistoryError("Could not remove this video.");
    return;
  }

  setWatchHistory((current) =>
    current.filter((item) => item.id !== id)
  );
}

async function clearWatchHistory() {
  const confirmed = window.confirm(
    "Are you sure you want to clear your entire watch history?"
  );

  if (!confirmed) return;

  const { error } = await supabase
    .from("watch_history")
    .delete()
    .eq("user_id", session.user.id);

  if (error) {
    console.error("Could not clear history:", error.message);
    setHistoryError("Could not clear watch history.");
    return;
  }

  setWatchHistory([]);
}

// Create a new playlist
async function createPlaylist(e) {
  e.preventDefault();

  const name = newPlaylistName.trim();

  if (!name) {
    setPlaylistError("Please enter a playlist name.");
    return;
  }

  setPlaylistError("");

  const { data, error } = await supabase
    .from("playlists")
    .insert({
      user_id: session.user.id,
      name,
      description: newPlaylistDescription.trim(),
    })
    .select()
    .single();

  if (error) {
    console.error("Playlist creation failed:", error.message);
    setPlaylistError("Could not create playlist.");
    return;
  }

  setPlaylists((current) => [data, ...current]);
  setNewPlaylistName("");
  setNewPlaylistDescription("");
  setShowCreatePlaylist(false);
}

// Rename a playlist
async function renamePlaylist(playlist) {
  const newName = window.prompt(
    "Enter a new playlist name:",
    playlist.name
  );

  if (!newName || !newName.trim()) return;

  const { data, error } = await supabase
    .from("playlists")
    .update({ name: newName.trim() })
    .eq("id", playlist.id)
    .eq("user_id", session.user.id)
    .select()
    .single();

  if (error) {
    console.error("Playlist rename failed:", error.message);
    setPlaylistError("Could not rename playlist.");
    return;
  }

  setPlaylists((current) =>
    current.map((item) =>
      item.id === playlist.id ? data : item
    )
  );

  setSelectedPlaylist((current) =>
    current?.id === playlist.id ? data : current
  );
}

// Delete a playlist
async function deletePlaylist(playlist) {
  const confirmed = window.confirm(
    `Delete "${playlist.name}"? Its saved videos will also be removed from this playlist.`
  );

  if (!confirmed) return;

  const { error } = await supabase
    .from("playlists")
    .delete()
    .eq("id", playlist.id)
    .eq("user_id", session.user.id);

  if (error) {
    console.error("Playlist deletion failed:", error.message);
    setPlaylistError("Could not delete playlist.");
    return;
  }

  setPlaylists((current) =>
    current.filter((item) => item.id !== playlist.id)
  );

  setSelectedPlaylist((current) =>
    current?.id === playlist.id ? null : current
  );
}

// Remove a video from a playlist
async function removePlaylistVideo(videoId) {
  if (!selectedPlaylist) return;

  const { error } = await supabase
    .from("playlist_videos")
    .delete()
    .eq("playlist_id", selectedPlaylist.id)
    .eq("video_id", videoId)
    .eq("user_id", session.user.id);

  if (error) {
    console.error("Could not remove playlist video:", error.message);
    setPlaylistError("Could not remove this video.");
    return;
  }

  setPlaylistVideos((current) =>
    current.filter((item) => item.video_id !== videoId)
  );
}
// Add a video to a playlist
async function addVideoToPlaylist(playlist) {
  if (!videoToAddToPlaylist || !session?.user?.id) return;

  setAddingToPlaylist(true);
  setPlaylistError("");

  const video = videoToAddToPlaylist;

  const { error } = await supabase
    .from("playlist_videos")
    .upsert(
      {
        playlist_id: playlist.id,
        user_id: session.user.id,
        video_id: video.video_id || video.id || video.title,
        title: video.title,
        channel: video.channel,
        video_url: video.video_url || video.src,
        thumbnail_url: video.image,
        position: 0,
      },
      {
        onConflict: "playlist_id,video_id",
      }
    );

  setAddingToPlaylist(false);

  if (error) {
    console.error("Adding video to playlist failed:", error.message);
    setPlaylistError("Could not add this video to the playlist.");
    return;
  }

  setVideoToAddToPlaylist(null);
  alert(`Added to "${playlist.name}"!`);
}

  // Sidebar navigation
  const navItems = [
    { name: "Home", icon: Home },
    { name: "Explore", icon: Compass },
    { name: "Shorts", icon: PlaySquare },
    { name: "Subscriptions", icon: Film },
  ];

 const libraryItems = [
  { name: "History", icon: History },
  { name: "Playlists", icon: PlaySquare },
  { name: "Your videos", icon: Play },
  { name: "Watch later", icon: Clock },
  { name: "Liked videos", icon: ThumbsUp },
];

  // All hooks are declared above these conditional returns
  if (authLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#0b0714",
          color: "white",
          fontSize: "18px",
        }}
      >
        Loading NoobTube...
      </div>
    );
  }

  if (!session) {
    return <Auth />;
  }

  // Video player
  if (selectedVideo) {
    return (
      <VideoPlayer
        video={selectedVideo}
        onClose={() => setSelectedVideo(null)}
      />
    );
  }

// Watch History page
if (activeNav === "History") {
  return (
    <div className="history-page">
      <header className="history-header">
        <button
          className="watch-back"
          onClick={() => setActiveNav("Home")}
        >
          <Home size={20} />
          Back to Home
        </button>

        <h1>
          <History size={26} />
          Watch History
        </h1>

        {watchHistory.length > 0 && (
          <button
            className="history-clear"
            onClick={clearWatchHistory}
          >
            Clear History
          </button>
        )}
      </header>

      <main className="history-content">
        <p className="history-subtitle">
          Videos you've watched on NoobTube.
        </p>

        {historyLoading && <p>Loading your history...</p>}

        {historyError && (
          <p className="history-error">{historyError}</p>
        )}

        {!historyLoading && watchHistory.length === 0 && (
          <div className="history-empty">
            <History size={42} />
            <h2>Your watch history is empty</h2>
            <p>Videos you watch will appear here.</p>
            <button onClick={() => setActiveNav("Home")}>
              Explore videos
            </button>
          </div>
        )}

        <div className="history-list">
          {watchHistory.map((item) => {
            const progress =
              item.duration_seconds > 0
                ? Math.min(
                    100,
                    (item.progress_seconds / item.duration_seconds) * 100
                  )
                : 0;

            return (
              <article className="history-item" key={item.id}>
                <div
                  className="history-thumbnail"
                  onClick={() =>
                    setSelectedVideo({
                      id: item.video_id,
                      title: item.title,
                      channel: item.channel,
                      src: item.video_url,
                      image: item.thumbnail_url,
                    })
                  }
                >
                  {item.thumbnail_url ? (
                    <img src={item.thumbnail_url} alt="" />
                  ) : (
                    <div className="history-no-thumbnail">
                      <Play size={28} />
                    </div>
                  )}

                  <div className="history-progress">
                    <div style={{ width: `${progress}%` }} />
                  </div>
                </div>

                <div className="history-info">
                  <h3>{item.title}</h3>
                  <p>{item.channel || "Unknown channel"}</p>
                  <p>
                    {new Date(item.last_watched_at).toLocaleString()}
                  </p>
                  <p>
                    {Math.floor(item.progress_seconds / 60)} min watched
                  </p>
                </div>

                <button
                  className="history-remove"
                  onClick={() => removeHistoryItem(item.id)}
                  title="Remove from history"
                >
                  ×
                </button>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}

// PLAYLISTS PAGE
if (activeNav === "Playlists") {
  return (
    <div className="playlist-page">
      <header className="playlist-header">
        <button
          className="watch-back"
          onClick={() => {
            setSelectedPlaylist(null);
            setActiveNav("Home");
          }}
        >
          <Home size={20} />
          Back to Home
        </button>

        <h1>
          <PlaySquare size={27} />
          {selectedPlaylist ? selectedPlaylist.name : "Your Playlists"}
        </h1>

        {selectedPlaylist ? (
          <button
            className="playlist-create-button"
            onClick={() => setSelectedPlaylist(null)}
          >
            All Playlists
          </button>
        ) : (
          <button
            className="playlist-create-button"
            onClick={() => setShowCreatePlaylist(!showCreatePlaylist)}
          >
            <Plus size={18} /> Create Playlist
          </button>
        )}
      </header>

      <main className="playlist-content">
        {playlistError && (
          <p className="playlist-error">{playlistError}</p>
        )}

        {!selectedPlaylist && (
          <>
            <p className="playlist-subtitle">
              Organize your favourite videos into collections.
            </p>

            {showCreatePlaylist && (
              <form
                className="playlist-create-form"
                onSubmit={createPlaylist}
              >
                <h2>Create a new playlist</h2>

                <input
                  type="text"
                  placeholder="Playlist name"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  maxLength={100}
                  required
                />

                <textarea
                  placeholder="Description (optional)"
                  value={newPlaylistDescription}
                  onChange={(e) =>
                    setNewPlaylistDescription(e.target.value)
                  }
                  rows={3}
                />

                <div className="playlist-form-actions">
                  <button type="submit">Create Playlist</button>
                  <button
                    type="button"
                    onClick={() => setShowCreatePlaylist(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {playlistsLoading ? (
              <p>Loading playlists...</p>
            ) : playlists.length === 0 ? (
              <div className="playlist-empty">
                <PlaySquare size={48} />
                <h2>No playlists yet</h2>
                <p>Create your first playlist to organize videos.</p>
                <button
                  onClick={() => setShowCreatePlaylist(true)}
                >
                  <Plus size={18} /> Create your first playlist
                </button>
              </div>
            ) : (
              <div className="playlist-grid">
                {playlists.map((playlist) => (
                  <article className="playlist-card" key={playlist.id}>
                    <button
                      className="playlist-card-main"
                      onClick={() => setSelectedPlaylist(playlist)}
                    >
                      <div className="playlist-card-art">
                        <PlaySquare size={42} />
                      </div>

                      <h3>{playlist.name}</h3>
                      <p>
                        {playlist.description || "No description"}
                      </p>
                    </button>

                    <div className="playlist-card-actions">
                      <button onClick={() => renamePlaylist(playlist)}>
                        Rename
                      </button>
                      <button onClick={() => deletePlaylist(playlist)}>
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {selectedPlaylist && (
          <>
            <p className="playlist-subtitle">
              {selectedPlaylist.description || "Your saved videos"}
            </p>

            {playlistVideosLoading ? (
              <p>Loading playlist videos...</p>
            ) : playlistVideos.length === 0 ? (
              <div className="playlist-empty">
                <Play size={45} />
                <h2>This playlist is empty</h2>
                <p>Add videos from the homepage to get started.</p>
                <button
                  onClick={() => {
                    setSelectedPlaylist(null);
                    setActiveNav("Home");
                  }}
                >
                  Explore videos
                </button>
              </div>
            ) : (
              <div className="playlist-video-list">
                {playlistVideos.map((item) => (
                  <article className="history-item" key={item.id}>
                    <div
                      className="history-thumbnail"
                      onClick={() =>
                        setSelectedVideo({
                          id: item.video_id,
                          title: item.title,
                          channel: item.channel,
                          src: item.video_url,
                          image: item.thumbnail_url,
                        })
                      }
                    >
                      {item.thumbnail_url ? (
                        <img src={item.thumbnail_url} alt="" />
                      ) : (
                        <div className="history-no-thumbnail">
                          <Play size={28} />
                        </div>
                      )}
                    </div>

                    <div className="history-info">
                      <h3>{item.title}</h3>
                      <p>{item.channel || "Unknown channel"}</p>
                    </div>

                    <button
                      className="history-remove"
                      title="Remove from playlist"
                      onClick={() => removePlaylistVideo(item.video_id)}
                    >
                      ×
                    </button>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}


  // Homepage
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand-area">
          <button className="icon-button">
            <Menu size={21} />
          </button>

          <a className="brand" href="#">
            <span className="brand-icon">
              <Play size={19} fill="white" />
            </span>
            <span>
              Noob<span className="brand-accent">Tube</span>
            </span>
          </a>
        </div>

        <div className="search-area">
          <div className="search-box">
            <Search size={19} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search videos..."
            />
            {search && (
              <button onClick={() => setSearch("")}>✕</button>
            )}
          </div>

          <button className="search-button">
            <Search size={20} />
          </button>
        </div>

        <div className="top-actions">
          <button className="create-button">
            <Plus size={18} /> Create
          </button>

          <button className="icon-button">
            <Bell size={21} />
          </button>

          <div className="avatar">
            {session.user?.email?.charAt(0).toUpperCase() || "N"}
          </div>

          <button
            className="icon-button"
            title="Sign out"
            onClick={async () => {
              const { error } = await supabase.auth.signOut();
              if (error) console.error("Sign out error:", error.message);
            }}
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <nav>
          {navItems.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${activeNav === name ? "active" : ""}`}
              onClick={() => setActiveNav(name)}
            >
              <Icon size={21} />
              <span>{name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-divider" />
        <p className="sidebar-heading">YOUR LIBRARY</p>

        {libraryItems.map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={`nav-item ${activeNav === name ? "active" : ""}`}
            onClick={() => setActiveNav(name)}
          >
            <Icon size={20} />
            <span>{name}</span>
          </button>
        ))}

        <div className="sidebar-divider" />
        <p className="sidebar-heading">EXPLORE</p>

        <button className="nav-item">
          <Flame size={20} />
          <span>Trending</span>
        </button>

        <button className="nav-item">
          <Music2 size={20} />
          <span>Music</span>
        </button>

        <button className="nav-item">
          <Gamepad2 size={20} />
          <span>Gaming</span>
        </button>

        <button className="nav-item">
          <Trophy size={20} />
          <span>Sports</span>
        </button>

        <button className="nav-item">
          <Podcast size={20} />
          <span>Podcasts</span>
        </button>

        <div className="sidebar-footer">
          NOOBTUBE · YOUR VIDEO SPACE
        </div>
      </aside>

      <main className="main-content">
        <section className="welcome">
          <div>
            <p className="eyebrow">WELCOME TO YOUR VIDEO SPACE</p>
            <h1>
              Discover something <span>new.</span>
            </h1>
            <p className="welcome-subtitle">
              Your world of videos, creativity and entertainment.
            </p>
          </div>

          <div className="welcome-decoration">
            <Play size={44} fill="currentColor" />
          </div>
        </section>

        <div className="category-bar">
          {categories.map((category) => (
            <button
              key={category}
              className={`category-chip ${
                activeCategory === category ? "selected" : ""
              }`}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <section className="video-section">
          <div className="section-heading">
            <div>
              <h2>Recommended for you</h2>
              <p>Handpicked videos to get you started</p>
            </div>

            <button className="subtle-button">
              <MoreVertical size={20} />
            </button>
          </div>

             {youtubeLoading ? (
              <div className="video-grid" aria-busy="true" aria-label="Loading videos">
                {Array.from({ length: 6 }).map((_, index) => (
                  <article className="video-card skeleton-card" key={index} aria-hidden="true">
                    <div className="thumbnail skeleton-shimmer" />
                    <div className="video-info">
                      <div className="channel-avatar skeleton-avatar skeleton-shimmer" />
                      <div className="video-text">
                        <div className="skeleton-line skeleton-title skeleton-shimmer" />
                        <div className="skeleton-line skeleton-title-short skeleton-shimmer" />
                        <div className="skeleton-line skeleton-meta skeleton-shimmer" />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
               ) : youtubeError ? (
               <div className="empty-state">
                 {youtubeError}
                  </div>
                  ) : filteredVideos.length > 0 ? (
            <div className="video-grid">
              {filteredVideos.map((video) => (
                <article
                  className="video-card"
                  key={video.title}
                  onClick={() => setSelectedVideo(video)}
                  style={{ cursor: "pointer" }}
                >
                  <div className="thumbnail">
                    <img src={video.image} alt="" />
                    <span className="duration">{video.duration}</span>
                    <button className="thumbnail-play">
                      <Play size={22} fill="white" />
                    </button>
                  </div>

                  <div className="video-info">
                    <div className="channel-avatar">
                      {video.channel.charAt(0)}
                    </div>

                    <div className="video-text">
                      <h3>{video.title}</h3>
                      <p>{video.channel}</p>
                      <p>
                        {video.views} · {video.time}
                      </p>
                    </div>

                    <button
                      className="more-button"
                      title="Add to playlist"
                      onClick={(e) => {
                      e.stopPropagation();
                      setVideoToAddToPlaylist(video);
                      }}
                      >
                        <Plus size={19} />
                        </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              No videos found. Try another search.
            </div>
          )}
        </section>

{videoToAddToPlaylist && (
  <div
    className="playlist-modal-overlay"
    onClick={() => setVideoToAddToPlaylist(null)}
  >
    <div
      className="playlist-modal"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="playlist-modal-header">
        <h2>Add to playlist</h2>
        <button onClick={() => setVideoToAddToPlaylist(null)}>
          ×
        </button>
      </div>

      <p>{videoToAddToPlaylist.title}</p>

      {playlistsLoading ? (
        <p>Loading playlists...</p>
      ) : playlists.length === 0 ? (
        <div className="playlist-modal-empty">
          <p>You haven't created any playlists yet.</p>
          <button
            onClick={() => {
              setVideoToAddToPlaylist(null);
              setActiveNav("Playlists");
              setShowCreatePlaylist(true);
            }}
          >
            <Plus size={17} /> Create Playlist
          </button>
        </div>
      ) : (
        <div className="playlist-modal-list">
          {playlists.map((playlist) => (
            <button
              key={playlist.id}
              disabled={addingToPlaylist}
              onClick={() => addVideoToPlaylist(playlist)}
            >
              <PlaySquare size={20} />
              <span>{playlist.name}</span>
              {addingToPlaylist ? "Saving..." : <Plus size={18} />}
            </button>
          ))}
        </div>
      )}
    </div>
  </div>
)}



        <section className="shorts-section">
          <div className="section-heading">
            <div>
              <h2>
                <PlaySquare size={22} /> NoobTube Shorts
              </h2>
              <p>Quick videos, endless discovery</p>
            </div>
          </div>

          <div className="shorts-placeholder">
            <div className="shorts-icon">
              <Play size={28} fill="currentColor" />
            </div>

            <div>
              <h3>Shorts are coming soon</h3>
              <p>
                We're making room for a whole new way to watch.
              </p>
            </div>
          </div>
        </section>

        <footer className="main-footer">
          NoobTube · Built for video lovers · Demo content
        </footer>
      </main>
    </div>
  );
}

export default App;
