import "./styles/articles.css";
import { articleListData } from "../../data";

export function Articles() {
  return (
    <section>
      <div className="articles-container">
        <h2 className="section-title">Articles</h2>
        <div className="articles-grid">
          {articleListData.map((val, idx) => {
            return (
              <a href={val.href} className="article-card" key={idx}>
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
