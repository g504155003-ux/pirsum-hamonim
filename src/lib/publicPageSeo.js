import { useLayoutEffect } from 'react';

const origin = 'https://pirsum-hamonim.com';

export const retryPublicPage = (attempt, error) => {
    const status = error?.response?.status ?? error?.status;
    return !error?.notFound && attempt < 2 && (!status || status >= 500 || [408, 429].includes(status));
};

export function publicPageQuery(queryKey, queryFn) {
    return {
        queryKey, queryFn, staleTime: 120000, gcTime: 300000,
        retry: retryPublicPage,
        retryDelay: attempt => 400 * 2 ** attempt
    };
}

// Install the current route's metadata before paint. A pending request is
// never evidence that the URL is missing or ineligible for indexing.
export function usePublicHead({ title, description, path, indexable, items }) {
    useLayoutEffect(() => {
        const url = origin + path;
        document.title = title;
        function meta(name, value) {
            const attr = name.startsWith('og:') ? 'property' : 'name';
            let tag = document.head.querySelector('meta[' + attr + '="' + name + '"]');
            if (!tag) {
                tag = document.createElement('meta');
                tag.setAttribute(attr, name);
                document.head.appendChild(tag);
            }
            tag.content = value;
        }
        meta('description', description);
        for (const prefix of ['og:', 'twitter:']) {
            meta(prefix + 'title', title);
            meta(prefix + 'description', description);
            meta(prefix + 'url', url);
        }
        let canonical = document.head.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.rel = 'canonical';
            document.head.appendChild(canonical);
        }
        canonical.href = url;
        if (typeof indexable === 'boolean') meta('robots', indexable ? 'index, follow' : 'noindex, follow');

        let schema;
        if (items?.length) {
            schema = document.createElement('script');
            schema.type = 'application/ld+json';
            schema.id = 'category-business-list';
            schema.textContent = JSON.stringify({
                '@context': 'https://schema.org', '@type': 'ItemList', name: title,
                url, itemListElement: items.map(({ name, path }, i) => ({
                    '@type': 'ListItem', position: i + 1, name, url: origin + path
                }))
            }).replace(/</g, '\\u003c');
            document.head.appendChild(schema);
        }
        return () => {
            schema?.remove();

            if (typeof indexable === 'boolean') {
                const tag = document.head.querySelector('meta[name="robots"]');
                if (tag?.content === (indexable ? 'index, follow' : 'noindex, follow')) tag.remove();
            }
        };
    }, [title, description, path, indexable, items]);
}
