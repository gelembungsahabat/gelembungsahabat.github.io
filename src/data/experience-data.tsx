export type ExperienceData = {
  date: string;
  role: string;
  company: string;
  location?: string;
  type: "Full-time" | "Contract" | "Internship";
  responsibilities?: string[];
  achievements: string[];
  technologies: string[];
  highlights?: string[];
};

export const experienceData: ExperienceData[] = [
  {
    date: "September 2026 – Now",
    role: "Software Engineer & IoT Engineer",
    company: "PT. Kreasi Evolusi Nusantara",
    location: "Indonesia",
    type: "Contract",
    responsibilities: [
      "Integrate Devices on Weightbridge with JIIPE Autogate Application",
      "Bugfixes JIIPE Autogate Application",
    ],
    achievements: [
      "Integrate Weightbridge Serial Data to JIIPE Autogate Application",
      "Sat in meetings with principals and helped shape technical decisions",
    ],
    technologies: [
      "ReactJS",
      "Typescript",
      "Rust",
      "GitLab CI/CD",
      "IoT",
      "Linux",
      "Docker",
    ],
  },
  {
    date: "December 2025 – July 2026",
    role: "Software Engineer",
    company: "CV Rangga",
    location: "Indonesia",
    type: "Full-time",
    responsibilities: [
      "Built GitLab CI/CD pipelines and deployed to private servers",
      "Helped research and development of new technologies",
      "Developed IoT systems for Coal Mining Sites",
    ],
    achievements: [
      "Wrote clear, maintainable code that the team could build on",
      "Built GPS RTK system for a Coal Mining Unit",
      "Sat in meetings with principals and helped shape technical decisions",
    ],
    technologies: [
      "ReactJS",
      "Typescript",
      "Python",
      "GitLab CI/CD",
      "IoT",
      "Linux",
      "Docker",
    ],
  },
  {
    date: "April 2021 – March 2025",
    role: "Product Engineer",
    company: "Zero One Group",
    location: "Indonesia",
    type: "Full-time",
    responsibilities: [
      "Developed and maintained internal dashboards and web applications",
      "Collaborated with backend engineers on API integration and data flows",
      "Led frontend architecture decisions for new features and improvements",
      "Participated in code reviews and mentored junior developers",
    ],
    achievements: [
      "Shipped internal tools with React and TypeScript that teams actually use",
      "Cut page load times with code splitting, lazy loading, and sane defaults",
      "Brought HTMX into the stack to reduce JS bloat while keeping interactivity",
      "Added Vitest + React Testing Library — caught bugs before they hit production",
      "Mentored juniors on React, TypeScript, and practical frontend patterns",
    ],
    technologies: [
      "React",
      "TypeScript",
      "HTMX",
      "Go",
      "JavaScript",
      "HTML/CSS",
      "Vitest",
    ],
    highlights: [
      "Led transition from vanilla JavaScript to React + TypeScript architecture",
      "Implemented accessibility improvements achieving WCAG AA compliance",
    ],
  },
  {
    date: "January 2021 – April 2021",
    role: "Frontend Developer",
    company: "Aegis E-Sport Academy",
    location: "Indonesia",
    type: "Full-time",
    responsibilities: [
      "Developed responsive landing pages and marketing websites",
      "Implemented UI/UX designs from Figma mockups to production code",
      "Ensured cross-browser compatibility and mobile responsiveness",
    ],
    achievements: [
      "Built landing pages that work on phones, tablets, and desktops",
      "Translated Figma mockups into working interfaces",
      "Delivered on time with clean, maintainable code",
    ],
    technologies: ["HTML", "CSS", "JavaScript", "Figma", "Responsive Design"],
    highlights: [
      "Focused on getting the details right and making it work across browsers",
    ],
  },
  {
    date: "November 2020 – December 2020",
    role: "Web Developer",
    company: "Nanas Media",
    location: "Indonesia",
    type: "Contract",
    responsibilities: [
      "Built custom WordPress websites for clients",
      "Implemented responsive designs and custom features",
      "Customized WordPress themes to meet client specifications",
    ],
    achievements: [
      "Delivered multiple client WordPress sites on time",
      "Customized themes to match each client's brand",
      "Made sure every site worked on mobile out of the box",
    ],
    technologies: ["WordPress", "PHP", "HTML", "CSS", "JavaScript"],
    highlights: ["Tight turnaround times, happy clients"],
  },
  {
    date: "December 2019 – March 2020",
    role: "Internship",
    company: "Aegis E-Sport Academy",
    location: "Indonesia",
    type: "Internship",
    responsibilities: [
      "Assisted in frontend development tasks",
      "Learned web development fundamentals and best practices",
      "Collaborated with development team on various projects",
    ],
    achievements: [
      "Completed projects during the internship",
      "Learned HTML, CSS, and JavaScript on the job",
      "Picked up new tools quickly and contributed to the team",
    ],
    technologies: ["HTML", "CSS", "JavaScript"],
    highlights: ["First professional exposure to web development"],
  },
];
