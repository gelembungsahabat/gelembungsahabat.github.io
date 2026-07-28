export type PortfolioListData = {
  title: string;
  subtitle: string;
  description: string;
  techStack: string[];
  achievements?: string[];
  imgUrl: string;
  liveUrl: string;
  githubUrl?: string;
  featured?: boolean;
};

export const portfolioListData: PortfolioListData[] = [
  {
    title: "Anime Search Application",
    subtitle: "Real-time anime database search with advanced filtering",
    description:
      "Anime search app built with the JikanAPI to practice API integration and state management. Real-time search, detailed anime pages with ratings, and a clean interface.",
    techStack: ["React", "TypeScript", "JikanAPI", "CSS3", "Vercel"],
    achievements: [
      "Real-time search with debounced API calls",
      "Responsive layout that works on mobile",
      "Clean UI showing ratings, synopsis, and details",
    ],
    imgUrl: "/images/anime-search-app.png",
    liveUrl: "https://anime-search-app-omega.vercel.app/",
    githubUrl: "https://github.com/gelembungsahabat/anime-search-app",
    featured: true,
  },
  {
    title: "NihonGo",
    subtitle: "learning Japanese using Next.js",
    description:
      "Japanese learning site built with Next.js. SSR pages, dynamic routing, and image optimization. Zero to Hero? More like Hiragana to conversation.",
    techStack: ["Next.js", "React", "TypeScript", "CSS3", "Vercel"],
    achievements: [
      "Server-side rendering for SEO",
      "Optimized images with Next.js Image",
      "Dynamic routing for lessons and quizzes",
    ],
    imgUrl: "/images/nihon-go.png",
    liveUrl: "https://gelembungsahabat-nihon-go.vercel.app/",
    githubUrl: "https://github.com/gelembungsahabat/otaku-portfolio",
    featured: true,
  },
  {
    title: "GitHub Pages Portfolio v1",
    subtitle: "First portfolio website with fullpage.js-style navigation",
    description:
      "First portfolio site with fullpage.js-style scrolling, clean layout, and fast load times. Focused on getting something solid online quickly.",
    techStack: ["HTML5", "CSS3", "JavaScript", "Fullpage.js", "Vercel"],
    achievements: [
      "Fullpage scrolling navigation",
      "Fast load times with minimal assets",
      "Responsive across devices",
    ],
    imgUrl: "/images/portfolio-v1.png",
    liveUrl: "https://gelembungsahabat-github-pages-v1.vercel.app/",
    githubUrl: "https://github.com/gelembungsahabat/github-pages-v1",
    featured: false,
  },
];
