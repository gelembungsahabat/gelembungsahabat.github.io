import "./App.css";
import "./game/game.css";
import { Articles, Hero, About, Experience, Skills, Contact } from "./sections";
import { Portfolio } from "./sections/portfolio-list";
import { VoxelWorld } from "./game/voxel-world";
import { SiteNav } from "./game/site-nav";

function App() {
  return (
    <div className="homepage">
      <SiteNav />
      <header className="hero">
        <VoxelWorld />
        <Hero />
      </header>
      <main id="main-content" className="sections">
        <About />
        <hr />
        <Skills />
        <hr />
        <Experience />
        <hr />
        <Portfolio />
        <hr />
        <Articles />
        <hr />
        <Contact />
      </main>
      <footer className="world-footer">
        <p>© 2026 Muhammad Wildan</p>
        <a href="#" className="footer-top" onClick={(e) => {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}>
          ▲ Back to top
        </a>
      </footer>
    </div>
  );
}

export default App;
