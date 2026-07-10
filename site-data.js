window.portfolioData = {
  person: {
    name: "Gurshawn Chatha",
    roleLabel: "Frontend-Focused Software Engineer",
    headline: "Frontend-focused software engineer building React, TypeScript, and Node.js products with AI integrations and real-time systems",
    heroCopy: "I build interactive web products that turn complex workflows into clear user experiences, with a focus on React, TypeScript, Node.js, API integrations, real-time systems, and practical AI features.",
    about: "I'm a frontend-focused software engineer who enjoys building interactive web products and turning complex systems into clear user experiences. I primarily work with React, TypeScript, JavaScript, and Node.js, with experience across APIs, real-time systems, asynchronous workflows, and AI integrations. At Derivita, I've built and maintained more than 1,000 production interactive components used by students in live classroom environments. Outside of work, I've built products including Rockin Rare Collectibles' customer website and inventory intake platform, as well as SyncSong, a collaborative real-time music application. I'm especially interested in product-focused engineering roles involving interactive interfaces, practical AI features, and technically interesting user experiences.",
    email: "shawnchatha@gmail.com",
    contactHeadline: "Let's build something useful.",
    contactCopy: "Available for frontend and product-focused software engineering opportunities.",
    skillGroups: [
      {
        group: "Top Skills",
        items: ["TypeScript", "Node.js", "React", "API Integration", "JavaScript"]
      },
      {
        group: "Frontend",
        items: ["React", "Next.js", "Vite", "Responsive UI Design", "State Management", "JSXGraph"]
      },
      {
        group: "Backend",
        items: ["Node.js", "Express", "REST APIs", "WebSockets", "BullMQ Workers"]
      },
      {
        group: "APIs & Integration",
        items: ["OpenAI API", "Stripe Checkout", "GitHub API", "GitHub Apps", "Discord Webhooks", "Spotify API", "Apple Music (MusicKit)", "OAuth 2.0"]
      },
      {
        group: "Data & Tools",
        items: ["PostgreSQL", "Prisma", "Redis", "Docker", "Render", "Vercel", "Git", "GitHub"]
      }
    ],
    likes: [
      "Interactive interfaces and technically interesting UX",
      "Practical AI features that support real workflows",
      "Real-time systems and synchronization challenges",
      "API integrations, automation, and auth flows",
      "Reliability work and edge-case handling"
    ],
    socialLinks: [
      { label: "GitHub", url: "https://github.com/chathaaa" },
      { label: "LinkedIn", url: "https://www.linkedin.com/in/gurshawnchatha/" }
    ]
  },
  seo: {
    siteTitle: "Gurshawn Chatha | Frontend-Focused Software Engineer",
    description: "Frontend-focused software engineer building React, TypeScript, and Node.js products with AI integrations, real-time systems, API integrations, and product-focused UI.",
    siteUrl: "https://chathaaa.github.io/",
    previewImage: "https://chathaaa.github.io/preview-card.png"
  },
  projects: [
    {
      title: "Rockin Rare Collectibles - Ecommerce + Inventory Intake System",
      role: "Full-Stack Developer (Client Project)",
      summary: "Built a two-part software system for a trading card ecommerce business: a public Next.js storefront and an internal inventory intake router for scanned-card operations.",
      highlights: [
        "Built a public Next.js storefront with searchable inventory, product pages, cart checkout, Stripe payments, Sell/Trade photo intake, and Rare Radar wishlists.",
        "Built an internal Card Intake Router for batch scan imports, image normalization, duplicate detection, AI-assisted card matching, pricing, routing, and review workflows.",
        "Integrated the storefront with protected public-safe inventory APIs for product data, signed images, seller quotes, reservations, sales write-backs, and Rare Radar matches.",
        "Implemented scanner and upload workflows for card-image intake, including front/back pairing, local scanner-agent tooling, and S3/R2-compatible image storage support.",
        "Designed rule-based routing and marketplace draft generation for SITE, TCGPLAYER, EBAY, BUNDLE, HOLD_REVIEW, and DO_NOT_LIST outcomes."
      ],
      category: "Ecommerce + Operations",
      tags: ["TypeScript", "Next.js", "React", "Node.js", "OpenAI API", "Stripe", "Prisma", "PostgreSQL", "Redis", "BullMQ"],
      liveUrl: "https://rockinrarecollectibles.com",
      repoUrl: ""
    },
    {
      title: "SyncSong - Cross-Platform Real-Time Music Sync App",
      role: "Full-Stack Developer (Personal Project)",
      summary: "Listen together across Spotify and Apple Music with a shared queue and real-time playback sync.",
      highlights: [
        "Built a real-time music listening app enabling Spotify and Apple Music users to share synchronized playback across platforms.",
        "Implemented host-authoritative WebSocket architecture for low-latency playback control and queue management.",
        "Designed an event-based message protocol (PLAY, PAUSE, ADD_TRACK, REORDER) to keep room state consistent.",
        "Debugged cross-SDK edge cases (auto-pause / auto-skip) and fixed desync issues by refactoring event flow.",
        "Implemented periodic state reconciliation + host resync to correct playback drift across clients."
      ],
      category: "Real-Time Web App",
      tags: ["JavaScript", "Node.js", "React", "WebSockets", "Vite", "Render", "Vercel", "Spotify API", "Apple Music (MusicKit)", "OAuth"],
      liveUrl: "https://sync-song-opal.vercel.app/",
      repoUrl: ""
    },
    {
      title: "Release Sanity - GitHub PR Risk Analysis Tool",
      role: "Full-Stack Developer (Personal Project)",
      statusNote: "Archived: no longer actively supported. The live demo may take a moment to wake up because it runs on a free server.",
      summary: "Auto-generate a PR 'what changed + what might be risky' summary and checklist before merge.",
      highlights: [
        "Built a GitHub App that analyzes pull request diffs and generates risk summaries before merge.",
        "Implemented GitHub App integration, OAuth, and webhook processing for real-time pull request updates.",
        "Designed heuristic-based analysis logic to detect high-risk changes (auth, database, API contracts).",
        "Built UI to display concise change summaries and actionable release checklists."
      ],
      category: "Archived Project",
      tags: ["TypeScript", "Node.js", "GitHub Apps", "Webhooks", "PostgreSQL", "Vercel"],
      liveUrl: "https://release-sanity.vercel.app/",
      repoUrl: ""
    }
  ]
};
