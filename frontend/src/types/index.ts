export interface Post {
  id: bigint;
  creator: string;
  imageUrl: string;
  caption: string;
  likes: bigint;
  totalEarned: bigint;
  timestamp: bigint;
}

export interface PostCreatedEvent {
  postId: bigint;
  creator: string;
  imageUrl: string;
  caption: string;
  timestamp: bigint;
}

export interface PostLikedEvent {
  postId: bigint;
  liker: string;
  amount: bigint;
  totalLikes: bigint;
}
