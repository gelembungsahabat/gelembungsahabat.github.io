import { PixelIcon } from "../game/pixel-icon";
import "./styles/about.css";

export function About() {
  return (
    <section id="about" className="section-about">
      <div className="container">
        <h2 className="section-title">
          <PixelIcon name="head" size={28} />
          About Me
        </h2>
        <div className="about-panel game-panel">
          <p className="about-lead">
            I’m a <strong>Software Engineer</strong> who loves turning ideas into
            interactive, scalable, and meaningful digital experiences.
          </p>

          <div className="about-content">
            <p>
              My journey began in <strong>Electrical Engineering</strong>, where I
              discovered how logic and creativity could blend through{" "}
              <strong>robotics</strong>. That curiosity soon grew into a passion
              for software, especially on <strong>Front-End</strong> — where
              design meets functionality and every detail shapes how people feel
              when using a product.
            </p>

            <p>
              Since then, I've built and maintained applications with{" "}
              <code>ReactJS</code>, <code>TypeScript</code>,{" "}
              <code>HTMX</code>, and <code>Go</code> — internal dashboards,
              backend systems, even IoT hardware for coal mining sites.
            </p>

            <p>
              I believe great engineering is about{" "}
              <strong>clarity, collaboration, and care</strong> — writing code
              that not only works, but communicates intention and creates impact.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
