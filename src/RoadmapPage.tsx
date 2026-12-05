import { useEffect, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  loadRoadmap,
  type RoadmapDifficulty,
  type RoadmapLocale,
} from './roadmapData';
import type { QuestionItem } from './parseQuestions';
import './questions.css';
import './markdown.css';

const markers: Record<RoadmapDifficulty, string> = {
  easy: '🟢',
  medium: '🟡',
};

const roadmapRepoUrl =
  'https://github.com/sumitsingh4411/frontend-interview-questions/tree/main';

const uiByLocale = {
  en: {
    home: '← Home',
    title: 'Roadmap',
    description: 'Questions by category. Easy first, then medium.',
    hardNote: 'Hard questions are in the',
    repoLabel: 'repository',
    contents: 'Categories',
    contentsAria: 'Categories',
    otherLocale: 'Русский',
    otherPath: '/roadmap/ru',
    showOther: 'Show Russian translation',
    showCurrent: 'Show English',
    currentCode: 'EN',
    otherCode: 'RU',
  },
  ru: {
    home: '← На главную',
    title: 'Roadmap',
    description: 'Вопросы по категориям. Сначала лёгкие, затем средние.',
    hardNote: 'Hard-вопросы есть в',
    repoLabel: 'репозитории',
    contents: 'Категории',
    contentsAria: 'Категории',
    otherLocale: 'English',
    otherPath: '/roadmap',
    showOther: 'Показать английский',
    showCurrent: 'Показать русский',
    currentCode: 'RU',
    otherCode: 'EN',
  },
} as const;

function normalizeMarkdown(content: string) {
  return content
    .trim()
    .replace(/^•\s+/gm, '- ')
    .replace(/```\s*\n(tsx|ts|jsx|js|css|html|bash|json)\n/g, '```$1\n');
}

function categoryQuestionCount(groups: { items: QuestionItem[] }[]) {
  return groups.reduce((total, group) => total + group.items.length, 0);
}

function openRoadmapCategory(id: string) {
  const node = document.getElementById(`roadmap-${id}`);
  if (node instanceof HTMLDetailsElement) node.open = true;
}

function QuestionCard({
  item,
  translation,
  marker,
  currentCode,
  otherCode,
  showOtherLabel,
  showCurrentLabel,
}: {
  item: QuestionItem;
  translation?: QuestionItem;
  marker: string;
  currentCode: 'EN' | 'RU';
  otherCode: 'EN' | 'RU';
  showOtherLabel: string;
  showCurrentLabel: string;
}) {
  const [showOther, setShowOther] = useState(false);
  const active = showOther && translation ? translation : item;

  const toggleTranslation = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setShowOther((value) => !value);
  };

  return (
    <details className="question-item">
      <summary>
        <span className="question-marker" aria-hidden="true">
          {marker}
        </span>
        <span className="question-summary-text">{active.question}</span>
        {translation ? (
          <button
            type="button"
            className="question-translate-btn"
            onClick={toggleTranslation}
            aria-pressed={showOther}
            title={showOther ? showCurrentLabel : showOtherLabel}
          >
            {showOther ? currentCode : otherCode}
          </button>
        ) : null}
      </summary>
      <div className="question-answer">
        <div className="markdown">
          <ReactMarkdown>{normalizeMarkdown(active.answer)}</ReactMarkdown>
        </div>
      </div>
    </details>
  );
}

export function RoadmapPage({ locale }: { locale: RoadmapLocale }) {
  const categories = loadRoadmap(locale);
  const ui = uiByLocale[locale];

  useEffect(() => {
    const openFromHash = () => {
      const id = window.location.hash.replace(/^#roadmap-/, '');
      if (id) openRoadmapCategory(id);
    };

    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  return (
    <div>
      <nav className="questions-topnav">
        <Link to="/" style={{ color: '#111', textDecoration: 'none' }}>
          {ui.home}
        </Link>
        <strong className="questions-topnav-title">{ui.title}</strong>
        <Link to={ui.otherPath} style={{ color: '#111', textDecoration: 'none' }}>
          {ui.otherLocale}
        </Link>
      </nav>

      <main className="questions-page">
        <h1>{ui.title}</h1>
        <p>
          {ui.description} {ui.hardNote}{' '}
          <a href={roadmapRepoUrl} target="_blank" rel="noopener noreferrer">
            {ui.repoLabel}
          </a>
          .
        </p>

        <nav className="questions-toc" aria-label={ui.contentsAria}>
          <h2>{ui.contents}</h2>
          <ul className="roadmap-toc">
            {categories.map((category) => (
              <li key={category.id}>
                <a
                  href={`#roadmap-${category.id}`}
                  onClick={() => openRoadmapCategory(category.id)}
                >
                  {category.title}
                  <span className="questions-toc-count">{categoryQuestionCount(category.groups)}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {categories.map((category) => (
          <details
            key={category.id}
            id={`roadmap-${category.id}`}
            className="questions-section roadmap-category"
          >
            <summary>
              <h2>{category.title}</h2>
            </summary>

            <div className="questions-list">
              {category.groups.flatMap((group) =>
                group.items.map((item, itemIndex) => (
                  <QuestionCard
                    key={`${group.difficulty}-${item.id}`}
                    item={item}
                    translation={group.translations[itemIndex]}
                    marker={markers[group.difficulty]}
                    currentCode={ui.currentCode}
                    otherCode={ui.otherCode}
                    showOtherLabel={ui.showOther}
                    showCurrentLabel={ui.showCurrent}
                  />
                )),
              )}
            </div>
          </details>
        ))}
      </main>
    </div>
  );
}
