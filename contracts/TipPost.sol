// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract TipPost {
    uint256 public postCount;
    uint256 public constant likeCost = 0.0001 ether;

    struct Post {
        uint256 id;
        address creator;
        string imageUrl;
        string caption;
        uint256 likes;
        uint256 totalEarned;
        uint256 timestamp;
    }

    mapping(uint256 => Post) public posts;
    mapping(uint256 => mapping(address => bool)) public hasLiked;
    mapping(address => uint256) public totalEarnedByUser;

    event PostCreated(
        uint256 indexed postId,
        address indexed creator,
        string imageUrl,
        string caption,
        uint256 timestamp
    );
    event PostLiked(
        uint256 indexed postId,
        address indexed liker,
        uint256 amount,
        uint256 totalLikes
    );

    function createPost(string calldata imageUrl, string calldata caption) external {
        require(bytes(imageUrl).length > 0, "Image URL required");
        require(bytes(caption).length > 0, "Caption required");

        postCount++;
        uint256 newPostId = postCount;

        posts[newPostId] = Post({
            id: newPostId,
            creator: msg.sender,
            imageUrl: imageUrl,
            caption: caption,
            likes: 0,
            totalEarned: 0,
            timestamp: block.timestamp
        });

        emit PostCreated(newPostId, msg.sender, imageUrl, caption, block.timestamp);
    }

    function likePost(uint256 postId) external payable {
        require(postId > 0 && postId <= postCount, "Post does not exist");
        require(msg.value == likeCost, "Must send exactly 0.0001 ETH");
        require(!hasLiked[postId][msg.sender], "Already liked");
        require(posts[postId].creator != msg.sender, "Cannot like own post");

        Post storage post = posts[postId];
        
        post.likes++;
        post.totalEarned += msg.value;
        totalEarnedByUser[post.creator] += msg.value;
        hasLiked[postId][msg.sender] = true;

        (bool success, ) = post.creator.call{value: msg.value}("");
        require(success, "Transfer failed");

        emit PostLiked(postId, msg.sender, msg.value, post.likes);
    }

    function getAllPosts() external view returns (Post[] memory) {
        Post[] memory allPosts = new Post[](postCount);
        for (uint256 i = 1; i <= postCount; i++) {
            allPosts[i - 1] = posts[i];
        }
        return allPosts;
    }

    function checkLiked(uint256 postId, address user) external view returns (bool) {
        return hasLiked[postId][user];
    }
}
