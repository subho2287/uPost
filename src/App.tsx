import { useEffect, useRef, useState, type FormEvent } from "react"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  Compass,
  Feather,
  Globe2,
  Heart,
  ImagePlus,
  Leaf,
  MessageCircle,
  Monitor,
  Moon,
  Plus,
  Search,
  Send,
  Sparkles,
  Sun,
  UserRound,
  X,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Toaster } from "@/components/ui/sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import {
  filterPosts,
  initialFeed,
  isSafeImageUrl,
  MAX_CONTENT,
  parseFeed,
  people,
  relativeTime,
  STORAGE_KEY,
  toggleItem,
  type FeedSort,
  type FeedState,
  type FeedView,
} from "@/lib/feed"

const navigation = [
  { id: "home", label: "Home feed", icon: Globe2 },
  { id: "explore", label: "Explore", icon: Compass },
  { id: "saved", label: "Bookmarks", icon: Bookmark },
  { id: "mine", label: "My posts", icon: UserRound },
] satisfies { id: FeedView; label: string; icon: typeof Globe2 }[]

const headings: Record<FeedView, { title: string; description: string }> = {
  home: {
    title: "A space for your perspective.",
    description: "Little thoughts. Big ideas. Everything in between.",
  },
  explore: {
    title: "Follow your curiosity.",
    description: "A fresh perspective is just a scroll away.",
  },
  saved: {
    title: "Worth coming back to.",
    description: "Your collection of thoughts that stayed with you.",
  },
  mine: {
    title: "Your little corner.",
    description: "Every thought you share starts something.",
  },
}

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  })
}

export default function App() {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [feed, setFeed] = useState<FeedState | null>(null)
  const [storageError, setStorageError] = useState("")
  const [view, setView] = useState<FeedView>("home")
  const [sort, setSort] = useState<FeedSort>("for-you")
  const [query, setQuery] = useState("")
  const [composerOpen, setComposerOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [name, setName] = useState("Alex Morgan")
  const [imageEnabled, setImageEnabled] = useState(false)
  const [imageUrl, setImageUrl] = useState("")
  const [formError, setFormError] = useState<{
    field: "name" | "content" | "image"
    message: string
  } | null>(null)
  const [activePostId, setActivePostId] = useState<string | null>(null)
  const [reply, setReply] = useState("")
  const [replyError, setReplyError] = useState("")
  const [visibleCount, setVisibleCount] = useState(5)
  const [failedImages, setFailedImages] = useState<string[]>([])
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        const state = raw ? parseFeed(raw) : initialFeed()
        setFeed(state)
        setName(state.name)
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Browser storage is unavailable."
        setStorageError(message)
        toast.error("Couldn't load your saved feed", { description: message })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "k") {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener("keydown", handleShortcut)
    return () => window.removeEventListener("keydown", handleShortcut)
  }, [])

  function persist(next: FeedState): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setFeed(next)
      return true
    } catch (error) {
      toast.error("Your change wasn't saved", {
        description:
          error instanceof Error
            ? error.message
            : "Check browser storage permissions and try again.",
      })
      return false
    }
  }

  function navigate(next: FeedView) {
    setView(next)
    setSort("for-you")
    setQuery("")
    setVisibleCount(5)
    scrollToTop()
  }

  function openComposer(content?: string) {
    if (content !== undefined) setDraft(content)
    setFormError(null)
    setComposerOpen(true)
  }

  function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!feed) return
    if (!name.trim() || name.trim().length > 40) {
      setFormError({
        field: "name",
        message: "Use a display name between 1 and 40 characters.",
      })
      return
    }
    if (!draft.trim() || draft.length > MAX_CONTENT) {
      setFormError({
        field: "content",
        message: `Write a thought between 1 and ${MAX_CONTENT.toLocaleString()} characters.`,
      })
      return
    }
    const image = imageEnabled ? imageUrl.trim() : ""
    if (image && !isSafeImageUrl(image)) {
      setFormError({
        field: "image",
        message:
          "Use a full http:// or https:// image URL without credentials.",
      })
      return
    }
    const author = name.trim()
    const next: FeedState = {
      ...feed,
      name: author,
      posts: [
        {
          id: crypto.randomUUID(),
          author,
          handle: "you",
          initials: author
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase(),
          content: draft.trim(),
          topic: "Everyday thoughts",
          createdAt: Date.now(),
          likes: 0,
          own: true,
          ...(image ? { image, imageAlt: `Image shared by ${author}` } : {}),
        },
        ...feed.posts,
      ],
    }
    if (!persist(next)) return
    setDraft("")
    setImageUrl("")
    setImageEnabled(false)
    setComposerOpen(false)
    navigate("home")
    toast.success("Your thought is out there", {
      description: "Saved in this browser. Thanks for adding your perspective.",
    })
  }

  function toggleSaved(id: string) {
    if (!feed) return
    const wasSaved = feed.saved.includes(id)
    if (persist({ ...feed, saved: toggleItem(feed.saved, id) })) {
      toast.success(
        wasSaved ? "Removed from bookmarks" : "Saved for a little later"
      )
    }
  }

  async function sharePost(content: string, author: string) {
    try {
      await navigator.clipboard.writeText(`${content}\n\n— ${author} on uPost`)
      toast.success("Post copied", {
        description: "Ready to share wherever the conversation takes you.",
      })
    } catch (error) {
      toast.error("Couldn't copy this post", {
        description:
          error instanceof Error
            ? error.message
            : "Clipboard access is unavailable.",
      })
    }
  }

  function addReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!feed || !activePostId) return
    if (!reply.trim() || reply.length > 1000) {
      setReplyError("Write a reply between 1 and 1,000 characters.")
      return
    }
    if (
      persist({
        ...feed,
        replies: {
          ...feed.replies,
          [activePostId]: [
            ...(feed.replies[activePostId] ?? []),
            {
              id: crypto.randomUUID(),
              author: feed.name,
              content: reply.trim(),
            },
          ],
        },
      })
    ) {
      setReply("")
      setReplyError("")
      toast.success("Reply added")
    }
  }

  const filtered = feed ? filterPosts(feed, view, sort, query) : []
  const activePost = feed?.posts.find((post) => post.id === activePostId)
  const ownInitials = (feed?.name ?? name)
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
  const tabs: { id: FeedSort; label: string; icon: typeof Sparkles }[] = [
    { id: "for-you", label: "For you", icon: Sparkles },
    { id: "latest", label: "Latest", icon: Leaf },
    { id: "following", label: "Following", icon: UserRound },
  ]

  return (
    <TooltipProvider delayDuration={350}>
      <a
        href="#main-feed"
        className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
      >
        Skip to feed
      </a>
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-xl">
        <div className="mx-auto grid h-20 max-w-[1320px] grid-cols-[1fr_auto] items-center gap-6 px-5 md:grid-cols-[210px_1fr_auto] lg:px-8">
          <Button
            variant="ghost"
            onClick={() => navigate("home")}
            className="w-fit gap-2.5 rounded-full px-0"
            aria-label="uPost home"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Feather aria-hidden="true" className="size-5" />
            </span>
            <span className="text-2xl font-semibold tracking-tighter">
              uPost<span className="text-muted-foreground">.</span>
            </span>
          </Button>
          <div className="hidden max-w-[460px] md:block">
            <InputGroup className="h-10 rounded-full">
              <InputGroupInput
                ref={searchRef}
                aria-label="Search posts"
                placeholder="Find a thought, a person, an idea..."
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setVisibleCount(5)
                }}
              />
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupAddon align="inline-end">
                {query ? (
                  <InputGroupButton
                    size="icon-xs"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                  >
                    <X />
                  </InputGroupButton>
                ) : (
                  <InputGroupText>
                    <kbd className="hidden text-xs lg:block">Ctrl K</kbd>
                  </InputGroupText>
                )}
              </InputGroupAddon>
            </InputGroup>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="Change appearance"
                >
                  {resolvedTheme === "dark" ? <Moon /> : <Sun />}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Appearance</DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={theme}
                    onValueChange={setTheme}
                  >
                    <DropdownMenuRadioItem value="light">
                      <Sun /> Light
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="dark">
                      <Moon /> Dark
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="system">
                      <Monitor /> System
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              className="hidden rounded-full px-5 sm:inline-flex"
              size="lg"
              onClick={() => openComposer()}
              disabled={!feed}
            >
              <Plus data-icon="inline-start" /> Write a post
            </Button>
            <Avatar className="hidden md:flex">
              <AvatarFallback>{ownInitials}</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1320px] items-start gap-8 px-5 py-8 md:grid-cols-[210px_minmax(0,1fr)] lg:px-8 xl:grid-cols-[210px_minmax(0,1fr)_280px]">
        <aside className="sticky top-28 hidden min-h-[calc(100svh-9rem)] flex-col justify-between gap-10 md:flex">
          <div className="flex flex-col gap-8">
            <nav aria-label="Main navigation" className="flex flex-col gap-2">
              {navigation.map(({ id, label, icon: Icon }) => (
                <Button
                  key={id}
                  variant={view === id ? "secondary" : "ghost"}
                  onClick={() => navigate(id)}
                  aria-current={view === id ? "page" : undefined}
                  className="h-11 justify-start gap-3 rounded-full px-4"
                >
                  <Icon data-icon="inline-start" /> {label}
                  {id === "saved" && Boolean(feed?.saved.length) && (
                    <Badge variant="outline" className="ml-auto">
                      {feed?.saved.length}
                    </Badge>
                  )}
                </Button>
              ))}
            </nav>
            <Separator />
            <div className="flex flex-col gap-3 px-4">
              <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                Your interests
              </p>
              {["Design", "Photography", "Everyday thoughts"].map((topic) => (
                <Button
                  key={topic}
                  variant="ghost"
                  className="justify-start rounded-full"
                  onClick={() => {
                    navigate("explore")
                    setQuery(topic)
                  }}
                >
                  <span className="text-muted-foreground">#</span> {topic}
                </Button>
              ))}
            </div>
            <Card size="sm">
              <CardHeader>
                <Leaf className="mb-2 size-5 text-muted-foreground" />
                <CardTitle>Less noise. More you.</CardTitle>
                <CardDescription>
                  No pressure to be perfect. Just a place to be yourself.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="link"
                  className="px-0"
                  onClick={() => openComposer()}
                  disabled={!feed}
                >
                  Share a little something <ArrowRight data-icon="inline-end" />
                </Button>
              </CardContent>
            </Card>
          </div>
          <div className="flex flex-col gap-4 px-4">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback>{ownInitials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {feed?.name ?? name}
                </p>
                <p className="text-xs text-muted-foreground">
                  Your personal space
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              A little more human.
              <br />
              &copy; {new Date().getFullYear()} uPost
            </p>
          </div>
        </aside>

        <main
          id="main-feed"
          tabIndex={-1}
          className="min-w-0 pb-24 outline-none md:pb-8"
        >
          <div className="mb-7 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
                {view === "home"
                  ? "Your everyday community"
                  : navigation.find((item) => item.id === view)?.label}
              </p>
              <Badge variant="outline">
                <span className="mr-1 size-1.5 rounded-full bg-foreground" />{" "}
                Local preview
              </Badge>
            </div>
            <h1 className="max-w-lg text-[clamp(1.8rem,3vw,2.5rem)] leading-[1.15] font-medium tracking-[-0.055em]">
              {headings[view].title}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {headings[view].description}
            </p>
          </div>

          <div className="mb-5 md:hidden">
            <InputGroup className="h-10 rounded-full">
              <InputGroupInput
                aria-label="Search posts"
                placeholder="Search thoughts, people, topics..."
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setVisibleCount(5)
                }}
              />
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              {query && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                  >
                    <X />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>
          </div>

          {view === "home" && (
            <Card className="mb-7">
              <CardHeader className="sr-only">
                <CardTitle>Share a thought</CardTitle>
                <CardDescription>
                  Post something to your local feed.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center gap-3">
                <Avatar size="lg">
                  <AvatarFallback>{ownInitials}</AvatarFallback>
                </Avatar>
                <Button
                  variant="ghost"
                  className="h-11 min-w-0 flex-1 justify-start rounded-full"
                  onClick={() => openComposer()}
                  disabled={!feed}
                >
                  <span className="truncate">
                    What's on your mind, {feed?.name.split(" ")[0] ?? "Alex"}?
                  </span>
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-full"
                      aria-label="Create a post with an image"
                      disabled={!feed}
                      onClick={() => {
                        setImageEnabled(true)
                        openComposer()
                      }}
                    >
                      <ImagePlus />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Add a photo</TooltipContent>
                </Tooltip>
              </CardContent>
              <CardFooter className="justify-between gap-3">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Globe2 className="size-3.5" /> A thought, a photo, a fresh
                  perspective.
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-full"
                  onClick={() => openComposer()}
                  disabled={!feed}
                >
                  Post <ArrowUpRight data-icon="inline-end" />
                </Button>
              </CardFooter>
            </Card>
          )}

          <Tabs
            value={sort}
            onValueChange={(value) => {
              setSort(value as FeedSort)
              setVisibleCount(5)
            }}
            className="gap-6"
          >
            <div className="flex items-center justify-between gap-3">
              <TabsList variant="line" aria-label="Feed order">
                {tabs.map(({ id, label, icon: Icon }) => (
                  <TabsTrigger key={id} value={id} className="px-1 sm:px-3">
                    <Icon data-icon="inline-start" />
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
              <span className="hidden text-xs text-muted-foreground sm:block">
                {filtered.length}{" "}
                {filtered.length === 1 ? "perspective" : "perspectives"}
              </span>
            </div>
            {tabs.map(({ id }) => (
              <TabsContent key={id} value={id} className="flex flex-col gap-5">
                {storageError ? (
                  <Empty className="border">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Bookmark />
                      </EmptyMedia>
                      <EmptyTitle>We couldn't open your saved feed</EmptyTitle>
                      <EmptyDescription>{storageError}</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                      <Button
                        variant="outline"
                        className="rounded-full"
                        onClick={() => window.location.reload()}
                      >
                        Try again
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        Your existing data has been left untouched.
                      </p>
                    </EmptyContent>
                  </Empty>
                ) : !feed ? (
                  <div
                    role="status"
                    aria-label="Loading your feed"
                    className="flex flex-col gap-5"
                  >
                    {[0, 1, 2].map((item) => (
                      <Card key={item} aria-hidden="true">
                        <CardHeader>
                          <div className="flex items-center gap-3">
                            <Skeleton className="size-10 rounded-full" />
                            <div className="flex flex-col gap-2">
                              <Skeleton className="h-4 w-28" />
                              <Skeleton className="h-3 w-20" />
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-4/5" />
                          <Skeleton className="h-4 w-3/5" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : !filtered.length ? (
                  <Empty className="min-h-72 border">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        {query ? (
                          <Search />
                        ) : view === "saved" ? (
                          <Bookmark />
                        ) : (
                          <Feather />
                        )}
                      </EmptyMedia>
                      <EmptyTitle>
                        {query
                          ? "No thoughts found"
                          : sort === "following"
                            ? "Good company starts here"
                            : view === "saved"
                              ? "Keep the good ones close"
                              : "Your story is still unwritten"}
                      </EmptyTitle>
                      <EmptyDescription>
                        {query
                          ? `Nothing matches "${query}". Try a different person, word, or topic.`
                          : sort === "following"
                            ? "Follow a few people to make this feed feel more like you. Browse Explore to find your people."
                            : view === "saved"
                              ? "Tap the bookmark on any post to save it for later."
                              : "Share your first thought. It doesn't have to be extraordinary."}
                      </EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                      <Button
                        variant="outline"
                        className="rounded-full"
                        onClick={() => {
                          if (query) setQuery("")
                          else if (view === "mine") openComposer()
                          else navigate("explore")
                        }}
                      >
                        {query
                          ? "Clear search"
                          : view === "mine"
                            ? "Write a post"
                            : "Explore the feed"}
                        <ArrowRight data-icon="inline-end" />
                      </Button>
                    </EmptyContent>
                  </Empty>
                ) : (
                  filtered.slice(0, visibleCount).map((post) => {
                    const liked = feed.liked.includes(post.id)
                    const saved = feed.saved.includes(post.id)
                    const following = feed.following.includes(post.handle)
                    const replies = feed.replies[post.id] ?? []
                    return (
                      <Card
                        key={post.id}
                        id={post.id}
                        className="post-enter [--card-spacing:--spacing(5)]"
                        data-testid="post"
                      >
                        <CardHeader className="grid-cols-[minmax(0,1fr)_auto]">
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar size="lg">
                              <AvatarFallback>{post.initials}</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <CardTitle
                                className="truncate"
                                title={post.author}
                              >
                                {post.author}
                              </CardTitle>
                              <CardDescription>
                                <span>@{post.handle}</span>
                                <span aria-hidden="true"> &middot; </span>
                                <time
                                  dateTime={new Date(
                                    post.createdAt
                                  ).toISOString()}
                                >
                                  {relativeTime(post.createdAt)}
                                </time>
                              </CardDescription>
                            </div>
                          </div>
                          <CardAction>
                            {post.own ? (
                              <Badge variant="secondary">You</Badge>
                            ) : (
                              <Button
                                variant={following ? "secondary" : "ghost"}
                                size="sm"
                                className="rounded-full"
                                aria-label={`${following ? "Unfollow" : "Follow"} ${post.author}`}
                                onClick={() =>
                                  persist({
                                    ...feed,
                                    following: toggleItem(
                                      feed.following,
                                      post.handle
                                    ),
                                  })
                                }
                              >
                                {following ? (
                                  <Check data-icon="inline-start" />
                                ) : (
                                  <Plus data-icon="inline-start" />
                                )}
                                {following ? "Following" : "Follow"}
                              </Button>
                            )}
                          </CardAction>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                          <p className="text-[15px] leading-[1.8] [overflow-wrap:anywhere] whitespace-pre-wrap">
                            {post.content}
                          </p>
                          {post.image &&
                            (failedImages.includes(post.id) ? (
                              <Empty className="border">
                                <EmptyHeader>
                                  <EmptyMedia variant="icon">
                                    <ImagePlus />
                                  </EmptyMedia>
                                  <EmptyTitle>Image unavailable</EmptyTitle>
                                  <EmptyDescription>
                                    The image couldn't be loaded. The post is
                                    still here.
                                  </EmptyDescription>
                                </EmptyHeader>
                                <EmptyContent>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="rounded-full"
                                    onClick={() =>
                                      setFailedImages((items) =>
                                        items.filter((item) => item !== post.id)
                                      )
                                    }
                                  >
                                    Retry image
                                  </Button>
                                </EmptyContent>
                              </Empty>
                            ) : (
                              <img
                                src={post.image}
                                alt={
                                  post.imageAlt ??
                                  `Image shared by ${post.author}`
                                }
                                className="aspect-[16/9] w-full rounded-lg object-cover"
                                loading="lazy"
                                onError={() =>
                                  setFailedImages((items) => [
                                    ...items,
                                    post.id,
                                  ])
                                }
                              />
                            ))}
                          <Badge variant="secondary" asChild>
                            <button
                              onClick={() => {
                                navigate("explore")
                                setQuery(post.topic)
                              }}
                            >
                              # {post.topic}
                            </button>
                          </Badge>
                        </CardContent>
                        <CardFooter className="justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Button
                              variant={liked ? "secondary" : "ghost"}
                              size="sm"
                              className="rounded-full"
                              aria-label={`${liked ? "Unlike" : "Like"} post by ${post.author}`}
                              aria-pressed={liked}
                              onClick={() =>
                                persist({
                                  ...feed,
                                  liked: toggleItem(feed.liked, post.id),
                                })
                              }
                            >
                              <Heart
                                data-icon="inline-start"
                                className={cn(
                                  liked &&
                                    "fill-current motion-safe:animate-in motion-safe:zoom-in-75"
                                )}
                              />
                              {post.likes + Number(liked)}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="rounded-full"
                              aria-label={`View replies to ${post.author}`}
                              onClick={() => {
                                setActivePostId(post.id)
                                setReply("")
                                setReplyError("")
                              }}
                            >
                              <MessageCircle data-icon="inline-start" />
                              {replies.length || "Reply"}
                            </Button>
                          </div>
                          <div className="flex items-center gap-1">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  className="rounded-full"
                                  aria-label={`Copy post by ${post.author}`}
                                  onClick={() =>
                                    void sharePost(post.content, post.author)
                                  }
                                >
                                  <ArrowUpRight />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Copy to share</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant={saved ? "secondary" : "ghost"}
                                  size="icon-sm"
                                  className="rounded-full"
                                  aria-label={`${saved ? "Unsave" : "Save"} post by ${post.author}`}
                                  aria-pressed={saved}
                                  onClick={() => toggleSaved(post.id)}
                                >
                                  <Bookmark
                                    className={cn(saved && "fill-current")}
                                  />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                {saved ? "Remove bookmark" : "Save for later"}
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        </CardFooter>
                      </Card>
                    )
                  })
                )}
                {feed && filtered.length > visibleCount && (
                  <Button
                    variant="outline"
                    className="mx-auto rounded-full px-6"
                    onClick={() => setVisibleCount((count) => count + 5)}
                  >
                    A little more inspiration{" "}
                    <ArrowDown data-icon="inline-end" />
                  </Button>
                )}
                {feed &&
                  filtered.length > 0 &&
                  filtered.length <= visibleCount && (
                    <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                      <Leaf className="size-5" />
                      <p className="text-xs">
                        You're all caught up. Go make a little life happen.
                      </p>
                      <Button
                        variant="link"
                        size="sm"
                        onClick={() => scrollToTop()}
                      >
                        Back to top
                      </Button>
                    </div>
                  )}
              </TabsContent>
            ))}
          </Tabs>
        </main>

        <aside
          aria-label="Community discovery"
          className="sticky top-28 hidden flex-col gap-5 xl:flex"
        >
          <Card>
            <CardHeader>
              <div className="mb-2 flex items-center justify-between">
                <Badge variant="secondary">
                  <Sparkles data-icon="inline-start" /> The daily prompt
                </Badge>
                <ArrowUpRight className="size-4 text-muted-foreground" />
              </div>
              <CardTitle>A little food for thought.</CardTitle>
              <CardDescription>
                What's something small that made your day better?
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-xs leading-relaxed text-muted-foreground">
                A good conversation doesn't need a grand beginning.
              </p>
            </CardContent>
            <CardFooter>
              <Button
                variant="outline"
                className="w-full rounded-full"
                onClick={() =>
                  openComposer("Something small that made my day better: ")
                }
                disabled={!feed}
              >
                Add your perspective <ArrowRight data-icon="inline-end" />
              </Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Find your kind of people</CardTitle>
              <CardDescription>A few voices worth following.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {people.map((person) => {
                const following = feed?.following.includes(person.handle)
                return (
                  <div
                    key={person.handle}
                    className="flex items-center gap-2.5"
                  >
                    <Avatar>
                      <AvatarFallback>{person.initials}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {person.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        @{person.handle}
                      </p>
                    </div>
                    <Button
                      size="icon-sm"
                      variant={following ? "secondary" : "outline"}
                      className="rounded-full"
                      aria-label={`${following ? "Unfollow" : "Follow"} ${person.name}`}
                      disabled={!feed}
                      onClick={() => {
                        if (feed)
                          persist({
                            ...feed,
                            following: toggleItem(
                              feed.following,
                              person.handle
                            ),
                          })
                      }}
                    >
                      {following ? <Check /> : <Plus />}
                    </Button>
                  </div>
                )
              })}
            </CardContent>
            <CardFooter>
              <Button
                variant="ghost"
                className="w-full rounded-full"
                onClick={() => navigate("explore")}
              >
                Explore more voices <ArrowRight data-icon="inline-end" />
              </Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>In the conversation</CardTitle>
              <CardDescription>
                Follow a thread that speaks to you.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {["Slow living", "Build in public", "Photography"].map(
                (topic, index) => (
                  <Button
                    key={topic}
                    variant="ghost"
                    className="h-auto justify-start gap-3 rounded-full py-2"
                    onClick={() => {
                      navigate("explore")
                      setQuery(topic)
                    }}
                  >
                    <span className="text-xs text-muted-foreground">
                      0{index + 1}
                    </span>
                    <span className="flex-1 text-left"># {topic}</span>
                    <ArrowUpRight data-icon="inline-end" />
                  </Button>
                )
              )}
            </CardContent>
          </Card>
          <div className="flex flex-col gap-3 px-2 py-2">
            <AvatarGroup>
              {people.map((person) => (
                <Avatar size="sm" key={person.handle}>
                  <AvatarFallback>{person.initials}</AvatarFallback>
                </Avatar>
              ))}
            </AvatarGroup>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Made for people, not algorithms.
              <br />A local demo with a little heart. Your posts and
              interactions stay in this browser.
            </p>
          </div>
        </aside>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t bg-background/95 px-2 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden"
      >
        {navigation.slice(0, 2).map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant={view === id ? "secondary" : "ghost"}
            size="icon-lg"
            className="rounded-full"
            aria-label={label}
            aria-current={view === id ? "page" : undefined}
            onClick={() => navigate(id)}
          >
            <Icon />
          </Button>
        ))}
        <Button
          size="icon-lg"
          className="rounded-full"
          aria-label="Write a post"
          onClick={() => openComposer()}
          disabled={!feed}
        >
          <Plus />
        </Button>
        {navigation.slice(2).map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant={view === id ? "secondary" : "ghost"}
            size="icon-lg"
            className="rounded-full"
            aria-label={label}
            aria-current={view === id ? "page" : undefined}
            onClick={() => navigate(id)}
          >
            <Icon />
          </Button>
        ))}
      </nav>

      <Dialog open={composerOpen} onOpenChange={setComposerOpen}>
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Every perspective starts somewhere.</DialogTitle>
            <DialogDescription>
              Share a thought, a story, or a moment. Make it yours.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={publish} className="flex flex-col gap-5">
            <FieldGroup>
              <Field data-invalid={formError?.field === "name"}>
                <FieldLabel htmlFor="display-name">Your name</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="display-name"
                    value={name}
                    maxLength={40}
                    onChange={(event) => {
                      setName(event.target.value)
                      setFormError(null)
                    }}
                    aria-invalid={formError?.field === "name"}
                    aria-describedby={
                      formError?.field === "name" ? "name-error" : undefined
                    }
                    required
                    autoComplete="nickname"
                  />
                  <InputGroupAddon>
                    <UserRound />
                  </InputGroupAddon>
                </InputGroup>
                {formError?.field === "name" && (
                  <FieldError id="name-error">{formError.message}</FieldError>
                )}
              </Field>
              <Field data-invalid={formError?.field === "content"}>
                <FieldLabel htmlFor="post-content" className="sr-only">
                  Your post
                </FieldLabel>
                <InputGroup>
                  <InputGroupTextarea
                    id="post-content"
                    autoFocus
                    placeholder="What's on your mind?"
                    className="max-h-64 min-h-40"
                    value={draft}
                    onChange={(event) => {
                      setDraft(event.target.value)
                      setFormError(null)
                    }}
                    maxLength={MAX_CONTENT}
                    aria-invalid={formError?.field === "content"}
                    aria-describedby={
                      formError?.field === "content"
                        ? "post-error"
                        : "post-help"
                    }
                    onKeyDown={(event) => {
                      if (
                        (event.ctrlKey || event.metaKey) &&
                        event.key === "Enter"
                      )
                        event.currentTarget.form?.requestSubmit()
                    }}
                  />
                  <InputGroupAddon
                    align="block-end"
                    className="justify-between"
                  >
                    <InputGroupButton
                      size="icon-sm"
                      aria-label={
                        imageEnabled
                          ? "Remove image attachment"
                          : "Add image attachment"
                      }
                      aria-pressed={imageEnabled}
                      onClick={() => {
                        setImageEnabled((value) => !value)
                        setFormError(null)
                      }}
                    >
                      <ImagePlus />
                    </InputGroupButton>
                    <InputGroupText>
                      {draft.length.toLocaleString()} /{" "}
                      {MAX_CONTENT.toLocaleString()}
                    </InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
                <FieldDescription id="post-help">
                  Text is welcome. So is a photo. Ctrl / Cmd + Enter to post.
                </FieldDescription>
                {formError?.field === "content" && (
                  <FieldError id="post-error">{formError.message}</FieldError>
                )}
              </Field>
              {imageEnabled && (
                <Field data-invalid={formError?.field === "image"}>
                  <FieldLabel htmlFor="image-url">
                    Image URL{" "}
                    <span className="text-muted-foreground">(optional)</span>
                  </FieldLabel>
                  <InputGroup>
                    <InputGroupInput
                      id="image-url"
                      type="url"
                      placeholder="https://example.com/your-photo.jpg"
                      value={imageUrl}
                      onChange={(event) => {
                        setImageUrl(event.target.value)
                        setFormError(null)
                      }}
                      aria-invalid={formError?.field === "image"}
                      aria-describedby={
                        formError?.field === "image" ? "image-error" : undefined
                      }
                    />
                    <InputGroupAddon>
                      <ImagePlus />
                    </InputGroupAddon>
                  </InputGroup>
                  <FieldDescription>
                    Use a direct link to an image you have permission to share.
                  </FieldDescription>
                  {formError?.field === "image" && (
                    <FieldError id="image-error">
                      {formError.message}
                    </FieldError>
                  )}
                </Field>
              )}
            </FieldGroup>
            <DialogFooter className="items-center sm:justify-between">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Globe2 className="size-3.5" /> Saved in this browser only
              </span>
              <Button
                type="submit"
                className="rounded-full px-5"
                disabled={!feed || !draft.trim() || !name.trim()}
              >
                Share your thought <Send data-icon="inline-end" />
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(activePostId)}
        onOpenChange={(open) => {
          if (!open) setActivePostId(null)
        }}
      >
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>A little conversation</DialogTitle>
            <DialogDescription>
              Replies are saved locally in this browser.
            </DialogDescription>
          </DialogHeader>
          {activePost && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback>{activePost.initials}</AvatarFallback>
                </Avatar>
                <p className="text-sm font-medium">{activePost.author}</p>
              </div>
              <p className="text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
                {activePost.content}
              </p>
              <Separator />
              {(feed?.replies[activePost.id] ?? []).length ? (
                <div className="flex flex-col gap-5">
                  {feed?.replies[activePost.id]?.map((item) => (
                    <div key={item.id} className="flex flex-col gap-1">
                      <p className="text-sm font-medium">{item.author}</p>
                      <p className="text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-muted-foreground">
                        {item.content}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <MessageCircle />
                    </EmptyMedia>
                    <EmptyTitle>Be the first to say something</EmptyTitle>
                    <EmptyDescription>
                      A kind word goes a long way.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
              <form onSubmit={addReply}>
                <FieldGroup>
                  <Field data-invalid={Boolean(replyError)}>
                    <FieldLabel htmlFor="reply">Your reply</FieldLabel>
                    <InputGroup>
                      <InputGroupTextarea
                        id="reply"
                        placeholder="Add to the conversation..."
                        value={reply}
                        onChange={(event) => {
                          setReply(event.target.value)
                          setReplyError("")
                        }}
                        maxLength={1000}
                        aria-invalid={Boolean(replyError)}
                        aria-describedby={
                          replyError ? "reply-error" : undefined
                        }
                      />
                      <InputGroupAddon
                        align="block-end"
                        className="justify-between"
                      >
                        <InputGroupText>{reply.length} / 1,000</InputGroupText>
                        <InputGroupButton
                          type="submit"
                          variant="default"
                          size="sm"
                          className="rounded-full"
                          disabled={!reply.trim()}
                        >
                          Reply <Send data-icon="inline-end" />
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    {replyError && (
                      <FieldError id="reply-error">{replyError}</FieldError>
                    )}
                  </Field>
                </FieldGroup>
              </form>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Toaster
        position="bottom-right"
        mobileOffset={{ bottom: 88 }}
        closeButton
      />
    </TooltipProvider>
  )
}
