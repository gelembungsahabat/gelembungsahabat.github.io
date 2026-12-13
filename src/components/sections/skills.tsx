import { skillsData } from "../../data";
import { PixelIcon } from "../game/pixel-icon";
import { categoryMeta } from "../game/skill-meta";
import "./styles/skills.css";

export function Skills() {
  return (
    <section id="skills" className="section-skills">
      <h2 className="section-title">
        <PixelIcon name="bag" size={28} />
        Skills & Technologies
      </h2>
      <div className="skills-content">
        {skillsData.map((category, i) => {
          const meta = categoryMeta(i);
          return (
            <div
              key={category.category}
              className={`skill-category game-panel ore-${meta.color}`}
            >
              <h3 className="skill-category-title">
                <span className="skill-category-icon" aria-hidden="true">
                  <PixelIcon name={meta.icon} size={22} />
                </span>
                {category.category}
              </h3>
              <div className="skill-badges">
                {category.skills.map((skill) => (
                  <div key={skill.name} className="skill-slot">
                    <PixelIcon name={meta.icon} size={30} className="skill-item" />
                    <span className="skill-badge">{skill.name}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
