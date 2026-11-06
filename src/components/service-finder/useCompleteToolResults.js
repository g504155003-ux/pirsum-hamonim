import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { getCompletedResultKey, mergeCompleteToolResults } from '@/components/service-finder/conversationResults';

export default function useCompleteToolResults(conversationId, messages) {
    const completedKey = getCompletedResultKey(messages);
    const query = useQuery({
        queryKey: ['service-finder-complete-results', conversationId, completedKey],
        enabled: Boolean(conversationId && completedKey),
        queryFn: () => base44.agents.getConversation(conversationId),
        staleTime: Infinity,
        retry: false,
        refetchOnWindowFocus: false,
        placeholderData: (previous, previousQuery) =>
            previousQuery?.queryKey[1] === conversationId ? previous : undefined,
    });
    return {
        messages: mergeCompleteToolResults(messages, query.data?.messages),
        isLoadingResults: query.isFetching,
        resultsError: query.isError ? 'לא הצלחנו לקבל את תוצאות החיפוש המלאות.' : '',
        retryResults: query.refetch,
    };
}