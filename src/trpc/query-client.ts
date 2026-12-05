import {
  defaultShouldDehydrateQuery,
  MutationCache,
  QueryClient,
} from "@tanstack/react-query";
import { reportDrawerShort } from "~/lib/drawer-bus";
import { transformer } from "~/lib/transformer";

export const createQueryClient = () =>
  new QueryClient({
    // DEC-067: «no alcanza el efectivo de la gaveta» → la ventana del dueño (DrawerCoverHost).
    mutationCache: new MutationCache({
      onError: (error, variables, _onMutateResult, mutation) => {
        reportDrawerShort(error, variables, mutation);
      },
    }),
    defaultOptions: {
      queries: {
        // With SSR, we usually want to set some default staleTime
        // above 0 to avoid refetching immediately on the client
        staleTime: 30 * 1000,
      },
      dehydrate: {
        serializeData: transformer.serialize,
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
      },
      hydrate: {
        deserializeData: transformer.deserialize,
      },
    },
  });
