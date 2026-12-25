import assert from "node:assert/strict"
import test from "node:test"
import {
  filterPosts,
  initialFeed,
  isSafeImageUrl,
  parseFeed,
  toggleItem,
} from "../src/lib/feed.ts"

test("saved feed round-trips posts, reactions, and replies", () => {
  const state = initialFeed(1_800_000_000_000)
  state.saved = [state.posts[0].id]
  state.liked = [state.posts[1].id]
  state.following = ["olivia"]
  state.replies[state.posts[0].id] = [
    { id: "reply-1", author: "Alex", content: "A lovely thought." },
  ]
  assert.deepEqual(parseFeed(JSON.stringify(state)), state)
})

test("malformed or unsafe stored feed data is rejected instead of replaced", () => {
  assert.throws(() => parseFeed("{"))
  assert.throws(() =>
    parseFeed(JSON.stringify({ ...initialFeed(), version: 2 }))
  )
  assert.throws(() =>
    parseFeed(
      JSON.stringify({ ...initialFeed(), replies: { post: [{ id: 12 }] } })
    )
  )
  const state = initialFeed()
  state.posts[0].image = "javascript:alert(1)"
  assert.throws(() => parseFeed(JSON.stringify(state)))
  state.posts[0].image = undefined
  state.posts[0].createdAt = 1e50
  assert.throws(() => parseFeed(JSON.stringify(state)))
})

test("search combines with bookmarks, own posts, and following filters", () => {
  const state = initialFeed(1_800_000_000_000)
  state.saved = ["the-art-of-noticing", "make-something-small"]
  state.following = ["olivia"]
  assert.deepEqual(
    filterPosts(state, "saved", "following", "  SLOW LIVING  ").map(
      (post) => post.id
    ),
    ["the-art-of-noticing"]
  )
  assert.equal(filterPosts(state, "mine", "latest", "").length, 0)
  assert.equal(
    filterPosts(state, "explore", "latest", "missing topic").length,
    0
  )
})

test("latest feed uses timestamps and toggles remove without duplicates", () => {
  const state = initialFeed(1_800_000_000_000)
  state.posts.reverse()
  assert.equal(
    filterPosts(state, "home", "latest", "")[0].id,
    "the-art-of-noticing"
  )
  assert.deepEqual(toggleItem(toggleItem([], "post"), "post"), [])
  assert.deepEqual(toggleItem(["post"], "post"), [])
})

test("image attachment URLs accept web images, not scripts or credentials", () => {
  assert.equal(isSafeImageUrl("https://example.com/photo.jpg"), true)
  for (const url of [
    "javascript:alert(1)",
    "data:text/html,hello",
    "/local.jpg",
    "https://user:secret@example.com/image",
    "not a url",
  ]) {
    assert.equal(isSafeImageUrl(url), false)
  }
})

test("For you balances recency and reactions while keeping new own posts first", () => {
  const state = initialFeed()
  state.posts[0].likes = 0
  state.posts[1].likes = 2000
  assert.equal(
    filterPosts(state, "home", "latest", "")[0].id,
    state.posts[0].id
  )
  assert.equal(
    filterPosts(state, "home", "for-you", "")[0].id,
    state.posts[1].id
  )
  state.posts.push({ ...state.posts[0], id: "own-post", own: true, likes: 0 })
  assert.equal(filterPosts(state, "home", "for-you", "")[0].id, "own-post")
})
