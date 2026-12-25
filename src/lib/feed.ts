export type Post = {
  id: string
  author: string
  handle: string
  initials: string
  content: string
  topic: string
  createdAt: number
  likes: number
  image?: string
  imageAlt?: string
  own?: boolean
}

export type Reply = { id: string; author: string; content: string }

export type FeedState = {
  version: 1
  posts: Post[]
  liked: string[]
  saved: string[]
  following: string[]
  replies: Record<string, Reply[]>
  name: string
}

export type FeedView = "home" | "explore" | "saved" | "mine"
export type FeedSort = "for-you" | "latest" | "following"

export const STORAGE_KEY = "upost.feed.v1"
export const MAX_CONTENT = 5000
export const people = [
  {
    name: "Olivia Chen",
    handle: "olivia",
    initials: "OC",
    role: "Designing a more thoughtful world",
  },
  {
    name: "Daniel Brooks",
    handle: "daniel",
    initials: "DB",
    role: "Building things. Staying curious.",
  },
  {
    name: "Sofia Martinez",
    handle: "sofia",
    initials: "SM",
    role: "Finding stories in the everyday",
  },
]

export function seedPosts(now = Date.now()): Post[] {
  return [
    {
      id: "the-art-of-noticing",
      author: "Olivia Chen",
      handle: "olivia",
      initials: "OC",
      content:
        "A small reminder: you don't have to turn every moment into something productive.\n\nSometimes a slow morning, a good coffee, and a little space to think are more than enough.",
      topic: "Slow living",
      createdAt: now - 18 * 60_000,
      likes: 128,
      image: "/images/mountains.jpg",
      imageAlt: "Quiet mountain peaks beneath a soft, cloud-filled sky",
    },
    {
      id: "make-something-small",
      author: "Daniel Brooks",
      handle: "daniel",
      initials: "DB",
      content:
        "The best side project isn't the one that changes the world. It's the one you actually finish.\n\nMade a tiny tool today that solves a tiny problem. Feels pretty great. What are you working on?",
      topic: "Build in public",
      createdAt: now - 42 * 60_000,
      likes: 86,
    },
    {
      id: "ordinary-magic",
      author: "Sofia Martinez",
      handle: "sofia",
      initials: "SM",
      content:
        "Took the long way home and found a corner of the city I'd never noticed before.\n\nThere's a whole world hiding in your usual route. Look up once in a while.",
      topic: "Photography",
      createdAt: now - 95 * 60_000,
      likes: 204,
      image: "/images/architecture.jpg",
      imageAlt:
        "Sunlight and shadows falling across minimal architectural lines",
    },
    {
      id: "less-but-better",
      author: "James Wilson",
      handle: "james",
      initials: "JW",
      content:
        "Good design is knowing what to leave out.\n\nI've been removing more than I've been adding this week. Fewer screens. Fewer decisions. More room for what matters.",
      topic: "Design",
      createdAt: now - 3 * 3_600_000,
      likes: 63,
    },
    {
      id: "a-page-a-day",
      author: "Maya Patel",
      handle: "maya",
      initials: "MP",
      content:
        "Just finished a book I've been reading one page at a time for months. Small steps still take you somewhere.\n\nWhat's one little habit that's made your days better?",
      topic: "Everyday thoughts",
      createdAt: now - 5 * 3_600_000,
      likes: 47,
    },
    {
      id: "curiosity-wins",
      author: "Olivia Chen",
      handle: "olivia",
      initials: "OC",
      content:
        "A question I'm taking into the weekend:\n\nWhat would I try if I didn't need to be good at it?\n\nMaybe a little curiosity is all the permission we need.",
      topic: "Everyday thoughts",
      createdAt: now - 8 * 3_600_000,
      likes: 112,
    },
  ]
}

export function initialFeed(now = Date.now()): FeedState {
  return {
    version: 1,
    posts: seedPosts(now),
    liked: [],
    saved: [],
    following: [],
    replies: {},
    name: "Alex Morgan",
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string")
}

export function isSafeImageUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

function isPost(value: unknown): value is Post {
  if (!isRecord(value)) return false
  return (
    ["id", "author", "handle", "initials", "content", "topic"].every(
      (key) => typeof value[key] === "string"
    ) &&
    typeof value.createdAt === "number" &&
    Number.isFinite(value.createdAt) &&
    Number.isFinite(new Date(value.createdAt).getTime()) &&
    typeof value.likes === "number" &&
    Number.isFinite(value.likes) &&
    value.likes >= 0 &&
    (value.image === undefined ||
      (typeof value.image === "string" &&
        (value.image === "/images/mountains.jpg" ||
          value.image === "/images/architecture.jpg" ||
          isSafeImageUrl(value.image)))) &&
    (value.imageAlt === undefined || typeof value.imageAlt === "string") &&
    (value.own === undefined || typeof value.own === "boolean")
  )
}

function isReply(value: unknown): value is Reply {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.author === "string" &&
    typeof value.content === "string"
  )
}

export function parseFeed(raw: string): FeedState {
  const value: unknown = JSON.parse(raw)
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !Array.isArray(value.posts) ||
    !value.posts.every(isPost) ||
    !isStringArray(value.liked) ||
    !isStringArray(value.saved) ||
    !isStringArray(value.following) ||
    typeof value.name !== "string" ||
    !isRecord(value.replies)
  ) {
    throw new Error(
      "The saved feed is invalid. Your browser data has not been overwritten."
    )
  }
  const validatedReplies = new Map<string, Reply[]>()
  for (const [id, replies] of Object.entries(value.replies)) {
    if (!Array.isArray(replies) || !replies.every(isReply)) {
      throw new Error(
        "The saved replies are invalid. Your browser data has not been overwritten."
      )
    }
    validatedReplies.set(id, replies)
  }
  return {
    version: 1,
    posts: value.posts,
    liked: value.liked,
    saved: value.saved,
    following: value.following,
    replies: Object.fromEntries(validatedReplies),
    name: value.name,
  }
}

export function filterPosts(
  state: FeedState,
  view: FeedView,
  sort: FeedSort,
  query: string
): Post[] {
  const search = query.trim().toLocaleLowerCase()
  const now = Date.now()
  return state.posts
    .filter((post) => {
      if (view === "saved" && !state.saved.includes(post.id)) return false
      if (view === "mine" && !post.own) return false
      if (sort === "following" && !state.following.includes(post.handle))
        return false
      return (
        !search ||
        `${post.author} ${post.handle} ${post.content} ${post.topic}`
          .toLocaleLowerCase()
          .includes(search)
      )
    })
    .sort((a, b) => {
      if (sort === "for-you" && view !== "mine") {
        const score = (post: Post) =>
          (post.likes + Number(state.liked.includes(post.id))) /
          (1 + Math.max(0, now - post.createdAt) / 3_600_000)
        return (
          Number(Boolean(b.own)) - Number(Boolean(a.own)) ||
          score(b) - score(a) ||
          b.createdAt - a.createdAt
        )
      }
      return b.createdAt - a.createdAt
    })
}

export function toggleItem(items: string[], item: string): string[] {
  return items.includes(item)
    ? items.filter((value) => value !== item)
    : [...items, item]
}

export function relativeTime(timestamp: number, now = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60_000))
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes}m ago`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`
  return `${Math.floor(minutes / 1440)}d ago`
}
