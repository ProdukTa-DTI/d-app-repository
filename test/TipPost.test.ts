import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";

describe("TipPost", async function () {
  const { viem } = await network.connect();
  const publicClient = await viem.getPublicClient();
  const [deployer, user1, user2] = await viem.getWalletClients();

  it("Should create a post", async function () {
    const tipPost = await viem.deployContract("TipPost");

    await tipPost.write.createPost([
      "https://example.com/image.jpg",
      "Hello world",
    ]);

    const postCount = await tipPost.read.postCount();
    assert.equal(postCount, 1n);

    const post = await tipPost.read.posts([1n]);
    assert.equal(post[1].toLowerCase(), deployer.account.address.toLowerCase());
    assert.equal(post[2], "https://example.com/image.jpg");
    assert.equal(post[3], "Hello world");
    assert.equal(post[4], 0n);
    assert.equal(post[5], 0n);
  });

  it("Should emit PostCreated event", async function () {
    const tipPost = await viem.deployContract("TipPost");

    const receipt = await publicClient.waitForTransactionReceipt({
      hash: await tipPost.write.createPost([
        "https://example.com/image.jpg",
        "Hello world",
      ]),
    });

    const logs = await publicClient.getContractEvents({
      address: tipPost.address,
      abi: tipPost.abi,
      eventName: "PostCreated",
      fromBlock: receipt.blockNumber,
      toBlock: receipt.blockNumber,
    });

    assert.equal(logs.length, 1);
    assert.equal(logs[0].args.postId, 1n);
    const creator = logs[0].args.creator;
    assert.ok(creator, "creator should be defined");
    assert.equal(creator.toLowerCase(), deployer.account.address.toLowerCase());
    assert.equal(logs[0].args.imageUrl, "https://example.com/image.jpg");
    assert.equal(logs[0].args.caption, "Hello world");
  });

  it("Should allow liking a post and transfer ETH to creator", async function () {
    const tipPost = await viem.deployContract("TipPost");

    await tipPost.write.createPost([
      "https://example.com/image.jpg",
      "Hello world",
    ]);

    const likeCost = await tipPost.read.likeCost();

    const receipt = await publicClient.waitForTransactionReceipt({
      hash: await tipPost.write.likePost([1n], { value: likeCost, account: user1.account.address }),
    });

    const logs = await publicClient.getContractEvents({
      address: tipPost.address,
      abi: tipPost.abi,
      eventName: "PostLiked",
      fromBlock: receipt.blockNumber,
      toBlock: receipt.blockNumber,
    });

    assert.equal(logs.length, 1);
    assert.equal(logs[0].args.postId, 1n);
    const liker = logs[0].args.liker;
    assert.ok(liker, "liker should be defined");
    assert.equal(liker.toLowerCase(), user1.account.address.toLowerCase());
    assert.equal(logs[0].args.amount, likeCost);
    assert.equal(logs[0].args.totalLikes, 1n);

    const post = await tipPost.read.posts([1n]);
    assert.equal(post[4], 1n);
    assert.equal(post[5], likeCost);

    const hasLiked = await tipPost.read.checkLiked([1n, user1.account.address]);
    assert.equal(hasLiked, true);
  });

  it("Should reject double like", async function () {
    const tipPost = await viem.deployContract("TipPost");

    await tipPost.write.createPost([
      "https://example.com/image.jpg",
      "Hello world",
    ]);

    const likeCost = await tipPost.read.likeCost();

    await tipPost.write.likePost([1n], { value: likeCost, account: user1.account.address });

    await assert.rejects(
      tipPost.write.likePost([1n], { value: likeCost, account: user1.account.address }),
      (err: any) => err.message.includes("Already liked"),
    );
  });

  it("Should reject self-like", async function () {
    const tipPost = await viem.deployContract("TipPost");

    await tipPost.write.createPost([
      "https://example.com/image.jpg",
      "Hello world",
    ]);

    const likeCost = await tipPost.read.likeCost();

    await assert.rejects(
      tipPost.write.likePost([1n], { value: likeCost }),
      (err: any) => err.message.includes("Cannot like own post"),
    );
  });
});