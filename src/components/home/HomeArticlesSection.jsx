import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import ArticleCard from '@/components/articles/ArticleCard';
import SectionHeader from './SectionHeader';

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
        <section aria-labelledby="home-articles-section" className="container mx-auto px-4">
            <SectionHeader
                id="home-articles-section"
                title="מאמרים וטיפים מבעלי העסקים"
                subtitle="ידע מקצועי, טיפים ומדריכים מבעלי העסקים של הקהילה"
                to="/articles"
                buttonText="לכל המאמרים"
                icon={BookOpen}
                iconClassName="text-teal-600"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                {articles.map((article) => (
                    <ArticleCard key={article.id} article={article} />
                ))}
            </div>
        </section>
    );
}