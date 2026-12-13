import "./styles/experience.css";
import { experienceData } from "../../data";
import { FaBriefcase, FaCalendar, FaMapMarkerAlt } from "react-icons/fa";
import { PixelIcon } from "../game/pixel-icon";

export function Experience() {
  return (
    <section id="experience" className="section-experiences">
      <h2 className="section-title">
        <PixelIcon name="scroll" size={28} />
        Experience
      </h2>

      <div className="experiences-list">
        {experienceData.map((exp, index) => {
          const ongoing = /now|present/i.test(exp.date);
          return (
            <article
              key={index}
              className={`experience-card game-panel${ongoing ? " is-active" : ""}`}
            >
              <div className="experience-header">
                <div className="experience-title-group">
                  <h3 className="experience-role">{exp.role}</h3>
                  <p className="experience-company">
                    <FaBriefcase aria-hidden="true" /> {exp.company}
                  </p>
                </div>

                <div className="experience-meta">
                  <span className="experience-date">
                    <FaCalendar aria-hidden="true" /> {exp.date}
                  </span>
                  {exp.location && (
                    <span className="experience-location">
                      <FaMapMarkerAlt aria-hidden="true" /> {exp.location}
                    </span>
                  )}
                  <span className="experience-type">{exp.type}</span>
                  {ongoing && <span className="experience-current">Current</span>}
                </div>
              </div>

              {exp.responsibilities && exp.responsibilities.length > 0 && (
                <div className="experience-section">
                  <h4>Responsibilities</h4>
                  <ul>
                    {exp.responsibilities.map((resp, i) => (
                      <li key={i}>{resp}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="experience-section">
                <h4>Key Achievements</h4>
                <ul className="achievements-list">
                  {exp.achievements.map((achievement, i) => (
                    <li key={i}>{achievement}</li>
                  ))}
                </ul>
              </div>

              <div className="experience-technologies">
                <h4>Technologies</h4>
                <div className="tech-stack">
                  {exp.technologies.map((tech) => (
                    <span key={tech} className="tech-badge">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
