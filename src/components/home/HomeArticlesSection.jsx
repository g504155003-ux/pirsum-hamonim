import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import ArticleCard from '@/components/articles/ArticleCard';
import { SectionHead } from '@/components/ds';

/**
 * מקטע מאמרים וטיפים בעמוד הבית — מציג כרטיסי מאמרים שאושרו ופורסמו על ידי המנהל.
 * המקטע מוסתר לגמרי כשאין מאמרים מפורסמים.
 */
export default function HomeArticlesSection({ limit = 6 }) {
    const { data: articles = [], isLoading } = useQuery({
        queryKey: ['homePublishedArticles'],
        queryFn: async () => {
            const page = await base44.entities.BusinessArticle.filter(
                { status: 'published' },
                { sort: '-published_at', limit }
            );
            return page?.items || [];
        },
        staleTime: 1000 * 60 * 5,
    });

    if (isLoading || articles.length === 0) return null;

    return (
        <section>
            <SectionHead title="מאמרים וטיפים" highlight="חדשים" link="/articles" linkLabel="לכל המאמרים" className="mb-6" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                {articles.map((article) => (
                    <ArticleCard key={article.id} article={article} />
                ))}
            </div>
        </section>
    );
}