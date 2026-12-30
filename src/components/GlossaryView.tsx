import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { GLOSSARY, LESSONS } from '../data/assess';
import { plural } from '../lib/progress';
import { DomainFilter, EmptyState, PageHeader } from './ui';
import type { AppView, DomainId } from '../types';

export const GlossaryView: React.FC<{ onNavigate: (view: AppView) => void }> = ({ onNavigate }) => {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState<DomainId | 'all'>('all');
  const q = query.trim().toLowerCase();
  const terms = GLOSSARY.filter(
    (g) =>
      (domain === 'all' || g.domainId === domain) &&
      (!q || `${g.term} ${g.long ?? ''} ${g.def}`.toLowerCase().includes(q)),
  );
  const groups = new Map<string, typeof terms>();
  for (const g of terms) {
    const first = g.term[0].toUpperCase();
    const key = /[A-Z]/.test(first) ? first : '0–9';
    groups.set(key, [...(groups.get(key) ?? []), g]);
  }

  return (
    <div className="page narrow">
      <PageHeader
        title="Glossary"
        sub={`${GLOSSARY.length} terms and acronyms, each linked to its lesson.`}
      />
      <div className="input-icon">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          aria-label="Search the glossary"
          placeholder="Search a term or acronym"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <DomainFilter value={domain} onChange={setDomain} />
      <p className="sr-only" role="status">
        {plural(terms.length, 'term')}
      </p>
      {terms.length === 0 && (
        <EmptyState
          title="No matching terms"
          text="Try a shorter word, or look in all domains."
          action={{
            label: 'Clear search',
            onClick: () => {
              setQuery('');
              setDomain('all');
            },
          }}
        />
      )}
      {[...groups].map(([key, list]) => (
        <section key={key} className="glossary-group">
          <h2>{key}</h2>
          <dl className="card glossary">
            {list.map((g) => {
              const lesson = LESSONS.get(g.lesson)!;
              return (
                <div key={g.term}>
                  <dt>
                    {g.term}
                    {g.long && <span>{g.long}</span>}
                  </dt>
                  <dd>
                    {g.def}{' '}
                    <button
                      className="text-link"
                      onClick={() =>
                        onNavigate({
                          type: 'lesson',
                          domainId: lesson.domain.id,
                          index: lesson.index,
                        })
                      }
                    >
                      Open the lesson<span className="sr-only"> for {g.term}</span>
                    </button>
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
    </div>
  );
};
