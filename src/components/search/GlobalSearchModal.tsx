import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CalendarClock, CheckSquare, Search, X } from 'lucide-react';
import { useAppData } from '../../context/AppContext';
import { formatDisplayDate, getDaysRemaining } from '../../utils/date';

interface SearchResultItem {
  id: string;
  kind: 'task' | 'subject' | 'exam';
  title: string;
  subtitle: string;
  route: string;
  badge?: string;
}

export function GlobalSearchModal() {
  const { data, isSearchOpen, setIsSearchOpen } = useAppData();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isSearchOpen) {
      setQuery('');
      setActiveIndex(0);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
  }, [isSearchOpen]);

  const subjectMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of data.subjects) {
      map.set(s.id, s.name);
    }
    return map;
  }, [data.subjects]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResultItem[] = [];

    for (const task of data.tasks) {
      const subjName = subjectMap.get(task.subjectId) ?? '';
      const matches =
        !q ||
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        subjName.toLowerCase().includes(q);
      if (matches) {
        list.push({
          id: `task-${task.id}`,
          kind: 'task',
          title: task.title,
          subtitle: `${subjName ? `${subjName} · ` : ''}Due ${formatDisplayDate(task.dueDate)}`,
          route: '/tasks',
          badge: task.status === 'completed' ? 'Completed' : task.priority,
        });
      }
    }

    for (const subject of data.subjects) {
      const matches =
        !q ||
        subject.name.toLowerCase().includes(q) ||
        subject.code.toLowerCase().includes(q);
      if (matches) {
        list.push({
          id: `subject-${subject.id}`,
          kind: 'subject',
          title: subject.name,
          subtitle: subject.code ? `Code: ${subject.code}` : 'Study subject',
          route: '/study',
          badge: 'Subject',
        });
      }
    }

    for (const exam of data.exams) {
      const matches =
        !q ||
        exam.name.toLowerCase().includes(q) ||
        exam.subject.toLowerCase().includes(q) ||
        exam.notes.toLowerCase().includes(q);
      if (matches) {
        const days = getDaysRemaining(exam.date);
        const daysLabel =
          days < 0 ? 'Past' : days === 0 ? 'Today' : `In ${days}d`;
        list.push({
          id: `exam-${exam.id}`,
          kind: 'exam',
          title: exam.name,
          subtitle: `${exam.subject} · ${formatDisplayDate(exam.date)}`,
          route: '/exams',
          badge: daysLabel,
        });
      }
    }

    return list.slice(0, 18);
  }, [data.tasks, data.subjects, data.exams, query, subjectMap]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsSearchOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        navigate(results[activeIndex].route);
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isSearchOpen, results, activeIndex, navigate, setIsSearchOpen]);

  if (!isSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-900/30 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setIsSearchOpen(false);
      }}
    >
      <div className="w-full max-w-xl bg-white rounded-2xl border border-[#E8E4EF] shadow-2xl shadow-violet-950/15 overflow-hidden animate-scale-in">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#EFEBF5]">
          <Search className="w-5 h-5 text-violet-600 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, subjects, or exams..."
            aria-label="Search tasks, subjects, and exams"
            className="flex-1 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none bg-transparent"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="text-xs font-medium text-slate-400 hover:text-slate-700 px-2 py-1 rounded-md border border-slate-200 cursor-pointer"
          >
            Esc
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center px-4">
              <p className="text-sm font-medium text-slate-700">
                {query.trim()
                  ? `No matches found for "${query.trim()}"`
                  : 'No tasks, subjects, or exams saved yet'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Search across your tasks, study subjects, and upcoming exams.
              </p>
            </div>
          ) : (
            <ul className="space-y-1" role="listbox">
              {results.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        navigate(item.route);
                        setIsSearchOpen(false);
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                        isSelected ? 'bg-violet-50 text-violet-950' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            item.kind === 'task'
                              ? 'bg-violet-100 text-violet-700'
                              : item.kind === 'subject'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {item.kind === 'task' && <CheckSquare className="w-4 h-4" />}
                          {item.kind === 'subject' && <BookOpen className="w-4 h-4" />}
                          {item.kind === 'exam' && <CalendarClock className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      {item.badge && (
                        <span className="text-[11px] font-medium capitalize px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 shrink-0">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#FAF8F5] border-t border-[#EFEBF5] flex items-center justify-between text-[11px] text-slate-500">
          <span>Use ↑↓ to navigate, Enter to open</span>
          <span>{results.length} result{results.length === 1 ? '' : 's'}</span>
        </div>
      </div>
    </div>
  );
}
