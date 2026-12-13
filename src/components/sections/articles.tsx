import "./styles/articles.css";
import { articleListData } from "../../data";
import { PixelIcon } from "../game/pixel-icon";

export function Articles() {
  return (
    <section id="articles" className="section-articles">
      <div className="articles-container">
        <h2 className="section-title">
          <PixelIcon name="book" size={28} />
          Articles
        </h2>
        <div className="articles-grid">
          {articleListData.map((val, idx) => {
            return (
              <a href={val.href} className={`article-card book-${idx % 4}`} key={idx}>
                <span className="article-book" aria-hidden="true">
                  <PixelIcon name="book" size={40} />
                </span>
                <div className="content-wrapper">
                  <h3>{val.title}</h3>
                  <h4>{val.subtitle}</h4>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
