import { useState, useCallback } from "react";
import { ethers } from "ethers";
import abi from "../abi/TipPost.json";
import type { Post } from "../types";

declare global {
  interface Window {
    ethereum?: any;
  }
}

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "";
const LIKE_COST = ethers.parseEther("0.0001");

export function useContract() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [txStatus, setTxStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [userEarnings, setUserEarnings] = useState<string>("0");

  const getContract = useCallback((signer?: ethers.Signer) => {
    if (!CONTRACT_ADDRESS) {
      throw new Error("Contract address not configured");
    }
    const provider = new ethers.BrowserProvider(window.ethereum);
    return new ethers.Contract(CONTRACT_ADDRESS, abi, signer || provider);
  }, []);

  const fetchPosts = useCallback(async () => {
    if (!CONTRACT_ADDRESS) return;
    
    setLoading(true);
    try {
      const contract = getContract();
      const allPosts = await contract.getAllPosts();
      const formattedPosts: Post[] = allPosts.map((post: any) => ({
        id: post.id,
        creator: post.creator,
        imageUrl: post.imageUrl,
        caption: post.caption,
        likes: post.likes,
        totalEarned: post.totalEarned,
        timestamp: post.timestamp,
      }));
      setPosts(formattedPosts);
    } catch (err: any) {
      console.error("Error fetching posts:", err);
    } finally {
      setLoading(false);
    }
  }, [getContract]);

  const fetchUserEarnings = useCallback(async (address: string) => {
    if (!CONTRACT_ADDRESS || !address) return;
    
    try {
      const contract = getContract();
      const earnings = await contract.totalEarnedByUser(address);
      setUserEarnings(ethers.formatEther(earnings));
    } catch (err: any) {
      console.error("Error fetching earnings:", err);
    }
  }, [getContract]);

  const createPost = useCallback(async (imageUrl: string, caption: string) => {
    setTxStatus("loading");
    setError(null);
    try {
      const signer = await new ethers.BrowserProvider(window.ethereum).getSigner();
      const contract = getContract(signer);
      const tx = await contract.createPost(imageUrl, caption);
      await tx.wait();
      setTxStatus("success");
      await fetchPosts();
    } catch (err: any) {
      setTxStatus("error");
      setError(err.reason || err.message || "Failed to create post");
      throw err;
    }
  }, [getContract, fetchPosts]);

  const likePost = useCallback(async (postId: bigint) => {
    setTxStatus("loading");
    setError(null);
    try {
      const signer = await new ethers.BrowserProvider(window.ethereum).getSigner();
      const contract = getContract(signer);
      const tx = await contract.likePost(postId, { value: LIKE_COST });
      await tx.wait();
      setTxStatus("success");
      await fetchPosts();
    } catch (err: any) {
      setTxStatus("error");
      setError(err.reason || err.message || "Failed to like post");
      throw err;
    }
  }, [getContract, fetchPosts]);

  const checkLiked = useCallback(async (postId: bigint, address: string) => {
    if (!CONTRACT_ADDRESS || !address) return false;
    
    try {
      const contract = getContract();
      return await contract.checkLiked(postId, address);
    } catch (err: any) {
      console.error("Error checking liked:", err);
      return false;
    }
  }, [getContract]);

  const resetTxStatus = useCallback(() => {
    setTxStatus("idle");
    setError(null);
  }, []);

  return {
    posts,
    loading,
    txStatus,
    error,
    userEarnings,
    fetchPosts,
    fetchUserEarnings,
    createPost,
    likePost,
    checkLiked,
    resetTxStatus,
  };
}
