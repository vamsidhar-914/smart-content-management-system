"use client";

import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { httpBatchStreamLink, loggerLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import { type inferRouterInputs, type inferRouterOutputs } from "@trpc/server";
import { useState, useEffect } from "react";
import SuperJSON from "superjson";

import { type AppRouter } from "~/server/api/root";
import { createQueryClient } from "./query-client";

let clientQueryClientSingleton: QueryClient | undefined = undefined;
const getQueryClient = () => {
  if (typeof window === "undefined") {
    // Server: always make a new query client
    return createQueryClient();
  }
  // Browser: use singleton pattern to keep the same query client
  clientQueryClientSingleton ??= createQueryClient();

  return clientQueryClientSingleton;
};

export const api = createTRPCReact<AppRouter>();

/**
 * Inference helper for inputs.
 *
 * @example type HelloInput = RouterInputs['example']['hello']
 */
export type RouterInputs = inferRouterInputs<AppRouter>;

/**
 * Inference helper for outputs.
 *
 * @example type HelloOutput = RouterOutputs['example']['hello']
 */
export type RouterOutputs = inferRouterOutputs<AppRouter>;

export function TRPCReactProvider(props: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  const [trpcClient] = useState(() =>
    api.createClient({
      links: [
        loggerLink({
          enabled: (op) =>
            process.env.NODE_ENV === "development" ||
            (op.direction === "down" && op.result instanceof Error),
        }),
        httpBatchStreamLink({
          transformer: SuperJSON,
          url: getBaseUrl() + "/api/trpc",
           headers() {
            const h = new Headers();
            h.set("x-trpc-source", "nextjs-react");

            if (typeof window !== "undefined") {
              const accessToken = localStorage.getItem("accessToken");
              if (accessToken) {
                h.set("Authorization", `Bearer ${accessToken}`);
              }
            }

            console.log("↓ Sending Headers: ", Object.fromEntries(h.entries()));

            return h;
          },
          // Handle authentication errors
                fetch: async (url, opts) => {
          let response = await fetch(url, opts);

          // If not 401, return original response
          if (response.status !== 401) return response;

          // No refresh token? Return the original 401 response
          if (typeof window === "undefined") return response;

          const refreshToken = localStorage.getItem("refreshToken");
          if (!refreshToken) return response;

          try {
            const refreshResponse = await fetch("/api/trpc/auth.refresh", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ json: { refreshToken } }),
            });

            const json = await refreshResponse.json();
            const newToken = json?.result?.data?.json?.accessToken;

            if (!newToken) return response; // <— Always return Response

            // Save new token
            localStorage.setItem("accessToken", newToken);

            // Retry original request with new token
            const retryHeaders = new Headers(opts?.headers);
            retryHeaders.set("Authorization", `Bearer ${newToken}`);

            return await fetch(url, {
              ...opts,
              headers: retryHeaders,
            });
          } catch (err) {
            console.error("Refresh failed:", err);
            return response; // <— Always return Response
          }
        }

        }),
      ],
    }),
  );


  return (
    <QueryClientProvider client={queryClient}>
      <api.Provider client={trpcClient} queryClient={queryClient}>
        {props.children}
      </api.Provider>
    </QueryClientProvider>
  );
}

function getBaseUrl() {
  if (typeof window !== "undefined") return window.location.origin;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return `http://localhost:${process.env.PORT ?? 3000}`;
}
