import { QueryClient } from '@tanstack/react-query';


export const queryClientInstance = new QueryClient({
	defaultOptions: {
		queries: {
			refetchOnWindowFocus: false,
			retry: 1,
			staleTime: 1000 * 60 * 2, // 2 minutes default - prevents flash of empty on mount
			gcTime: 1000 * 60 * 10,   // Keep unused cache for 10 minutes
		},
	},
});