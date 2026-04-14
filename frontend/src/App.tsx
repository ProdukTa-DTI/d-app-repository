import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { useWallet } from "./hooks/useWallet";
import { useContract } from "./hooks/useContract";

const LIKE_COST = "0.0001 ETH";

function App() {
  const { address, isConnected, isCorrectNetwork, isConnecting, connect, switchNetwork } = useWallet();
  const { posts, loading, txStatus, error, userEarnings, fetchPosts, fetchUserEarnings, createPost, likePost, checkLiked } = useContract();
  
  const [imageUrl, setImageUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [imageErrors, setImageErrors] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isConnected && isCorrectNetwork) {
      fetchPosts();
    }
  }, [isConnected, isCorrectNetwork, fetchPosts]);

  useEffect(() => {
    if (address && isCorrectNetwork) {
      fetchUserEarnings(address);
    }
  }, [address, isCorrectNetwork, fetchUserEarnings]);

  useEffect(() => {
    if (address && posts.length > 0) {
      checkAllLiked();
    }
  }, [address, posts]);

  const checkAllLiked = async () => {
    const liked = new Set<string>();
    for (const post of posts) {
      const hasLiked = await checkLiked(post.id, address!);
      if (hasLiked) {
        liked.add(post.id.toString());
      }
    }
    setLikedPosts(liked);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl || !caption) return;
    
    if (!isValidUrl(imageUrl)) {
      alert("Please enter a valid image URL");
      return;
    }

    await createPost(imageUrl, caption);
    setImageUrl("");
    setCaption("");
  };

  const handleLike = async (postId: bigint) => {
    if (!isConnected) {
      alert("Please connect your wallet first");
      return;
    }
    if (!isCorrectNetwork) {
      await switchNetwork();
      return;
    }
    await likePost(postId);
  };

  const handleImageError = (postId: string) => {
    setImageErrors(prev => new Set(prev).add(postId));
  };

  const isValidUrl = (url: string) => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const formatTimestamp = (timestamp: bigint) => {
    return new Date(Number(timestamp) * 1000).toLocaleDateString();
  };

  if (!isConnected) {
    return (
      <div className="container">
        <header>
          <h1>TipPost</h1>
          <p>Tip creators for their posts</p>
        </header>
        <div className="connect-section">
          <button onClick={connect} disabled={isConnecting} className="btn-primary">
            {isConnecting ? "Connecting..." : "Connect Wallet"}
          </button>
        </div>
      </div>
    );
  }

  if (!isCorrectNetwork) {
    return (
      <div className="container">
        <header>
          <h1>TipPost</h1>
          <div className="wallet-info">
            <span>{formatAddress(address!)}</span>
          </div>
        </header>
        <div className="network-warning">
          <p>Please switch to Sepolia network</p>
          <button onClick={switchNetwork} className="btn-warning">
            Switch to Sepolia
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <header>
        <h1>TipPost</h1>
        <div className="wallet-info">
          <span className="earnings">Earnings: {userEarnings} ETH</span>
          <span>{formatAddress(address!)}</span>
          <button onClick={connect} className="btn-secondary">Disconnect</button>
        </div>
      </header>

      <main>
        <section className="create-post">
          <h2>Create Post</h2>
          <form onSubmit={handleCreatePost}>
            <input
              type="text"
              placeholder="Image URL"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              required
            />
            <button type="submit" disabled={txStatus === "loading"} className="btn-primary">
              {txStatus === "loading" ? "Creating..." : "Create Post"}
            </button>
          </form>
          {txStatus === "success" && <p className="success">Post created successfully!</p>}
          {txStatus === "error" && <p className="error">{error}</p>}
        </section>

        <section className="feed">
          <h2>Feed</h2>
          {loading ? (
            <p>Loading posts...</p>
          ) : posts.length === 0 ? (
            <p>No posts yet. Be the first to create one!</p>
          ) : (
            <div className="posts">
              {[...posts].reverse().map((post) => (
                <div key={post.id.toString()} className="post-card">
                  {imageErrors.has(post.id.toString()) ? (
                    <div className="image-fallback">Image not available</div>
                  ) : (
                    <img
                      src={post.imageUrl}
                      alt={post.caption}
                      onError={() => handleImageError(post.id.toString())}
                    />
                  )}
                  <div className="post-content">
                    <p className="caption">{post.caption}</p>
                    <div className="post-meta">
                      <span>By {formatAddress(post.creator)}</span>
                      <span>{formatTimestamp(post.timestamp)}</span>
                    </div>
                    <div className="post-stats">
                      <span>❤️ {post.likes.toString()}</span>
                      <span>💰 {ethers.formatEther(post.totalEarned)} ETH</span>
                    </div>
                    <button
                      onClick={() => handleLike(post.id)}
                      disabled={txStatus === "loading" || post.creator.toLowerCase() === address?.toLowerCase() || likedPosts.has(post.id.toString())}
                      className={`btn-like ${likedPosts.has(post.id.toString()) ? "liked" : ""}`}
                    >
                      {likedPosts.has(post.id.toString()) ? "❤️ Liked" : `❤️ Like (${LIKE_COST})`}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
