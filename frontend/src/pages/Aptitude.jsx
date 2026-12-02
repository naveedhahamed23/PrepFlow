import { useMemo } from "react";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import AptitudeCategoryCard from "../components/aptitude/AptitudeCategoryCard";
import AptitudeOverviewStats from "../components/aptitude/AptitudeOverviewStats";
import AptitudeTopicCard from "../components/aptitude/AptitudeTopicCard";
import AptitudeActivity from "../components/aptitude/AptitudeActivity";
import { SkeletonCard } from "../components/ui/Skeleton";
import { useFetch } from "../hooks/useFetch";
import aptitudeService from "../services/aptitudeService";

function LoadingCards({ label, count = 4 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label={label} aria-busy="true">
      {Array.from({ length: count }, (_, index) => <SkeletonCard key={index} />)}
    </div>
  );
}

function LoadError({ children, onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
      <span>{children}</span>
      <button type="button" className="pf-control" onClick={onRetry}>Retry</button>
    </div>
  );
}

export default function Aptitude() {
  const { categorySlug } = useParams();
  const {
    data: categories,
    loading: categoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useFetch((signal) => aptitudeService.getCategories(signal), []);
  const {
    data: summary,
    loading: summaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useFetch((signal) => aptitudeService.getSummary(signal), []);

  const categoryList = useMemo(() => categories || [], [categories]);
  const selectedCategory = useMemo(
    () => categoryList.find((category) => category.slug === categorySlug),
    [categoryList, categorySlug],
  );
  const categoryId = selectedCategory?.id;
  const {
    data: topics,
    loading: topicsLoading,
    error: topicsError,
    refetch: refetchTopics,
  } = useFetch(
    (signal) => categoryId
      ? aptitudeService.getCategoryTopics(categoryId, signal)
      : Promise.resolve({ data: [] }),
    [categoryId],
  );

  const totalTopics = categoryList.reduce((total, category) => total + (category.topicCount || 0), 0);

  return (
    <div className="pf-page">
      <header className="pf-page-header">
        <div>
          <p className="pf-eyebrow">Practice workspace{totalTopics ? ` · ${totalTopics} topics` : ""}</p>
          <h1 className="pf-page-title">Aptitude Practice</h1>
          <p className="pf-page-lead">
            Choose a topic to build your quantitative, reasoning, verbal and data interpretation skills.
          </p>
        </div>
        {categorySlug ? (
          <Link to="/app/aptitude#categories" className="pf-control">
            <ArrowLeft size={16} aria-hidden="true" />
            Browse categories
          </Link>
        ) : (
          <a href="#categories" className="pf-control pf-control--primary">
            Choose a category
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        )}
      </header>

      <section aria-labelledby="aptitude-overview-heading">
        <div className="mb-4">
          <h2 id="aptitude-overview-heading" className="pf-panel-title">Your activity</h2>
          <p className="pf-panel-copy">Progress shown here comes from aptitude records saved to your account.</p>
        </div>
        <AptitudeOverviewStats
          summary={summary}
          loading={summaryLoading}
          error={summaryError}
          onRetry={refetchSummary}
        />
      </section>

      {!categorySlug && (
        <section id="categories" aria-labelledby="aptitude-categories-heading" className="scroll-mt-6">
          <div className="mb-4">
            <h2 id="aptitude-categories-heading" className="pf-panel-title">Practice categories</h2>
            <p className="pf-panel-copy">Choose a category to see its topics.</p>
          </div>

          {categoriesLoading ? (
            <LoadingCards label="Loading aptitude categories" />
          ) : categoriesError ? (
            <LoadError onRetry={refetchCategories}>Aptitude categories could not be loaded.</LoadError>
          ) : categoryList.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {categoryList.map((category) => (
                <AptitudeCategoryCard key={category.id} category={category} />
              ))}
            </div>
          ) : (
            <div className="pf-empty">
              <BookOpen size={20} aria-hidden="true" />
              <p>No aptitude categories are available.</p>
            </div>
          )}
        </section>
      )}

      {categorySlug && (
        <section aria-labelledby="aptitude-topics-heading">
          {categoriesLoading ? (
            <LoadingCards label="Loading selected aptitude category" count={3} />
          ) : categoriesError ? (
            <LoadError onRetry={refetchCategories}>The selected aptitude category could not be loaded.</LoadError>
          ) : !selectedCategory ? (
            <div className="pf-empty">
              <BookOpen size={20} aria-hidden="true" />
              <p>This aptitude category is not available.</p>
              <Link to="/app/aptitude#categories" className="font-medium text-primary-light hover:text-text">
                View all categories
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-4">
                <p className="pf-eyebrow">Aptitude topics</p>
                <h2 id="aptitude-topics-heading" className="pf-panel-title">{selectedCategory.name}</h2>
                <p className="pf-panel-copy">{selectedCategory.description}</p>
              </div>

              {topicsLoading ? (
                <LoadingCards label={`Loading ${selectedCategory.name} topics`} count={3} />
              ) : topicsError ? (
                <LoadError onRetry={refetchTopics}>Topics in this category could not be loaded.</LoadError>
              ) : topics?.length ? (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {topics.map((topic, index) => (
                    <AptitudeTopicCard key={topic.id} topic={topic} index={index} />
                  ))}
                </div>
              ) : (
                <div className="pf-empty">
                  <BookOpen size={20} aria-hidden="true" />
                  <p>No topics are available in this category.</p>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {!categorySlug && <AptitudeActivity />}
    </div>
  );
}
