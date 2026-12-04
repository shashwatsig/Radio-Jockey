"use client";

import * as React from "react";

import { dedupeTracks } from "./dedupe";
import { ApiError, fetchSearch, fetchTrending, type SearchQuery } from "./client";
import type { Cursors, ProviderStatus, SearchResponse, Track } from "./types";

export type FeedSource = { mode: "search"; query: SearchQuery } | { mode: "trending" };

interface FeedData {
  /** Which source these results belong to. */
  key: string;
  items: Track[];
  cursors: Cursors;
  hasMore: boolean;
  providers: ProviderStatus[];
  error: string | null;
  loadingMore: boolean;
}

type Action =
  | { type: "first"; key: string; res: SearchResponse }
  | { type: "more"; res: SearchResponse }
  | { type: "fail"; key: string; message: string }
  | { type: "moreStart" }
  | { type: "moreFail"; message: string }
  | { type: "reset" };

function reducer(state: FeedData, action: Action): FeedData {
  switch (action.type) {
    case "first":
      return {
        key: action.key,
        items: dedupeTracks(action.res.items),
        cursors: action.res.nextCursors,
        hasMore: action.res.hasMore,
        providers: action.res.providers,
        error: null,
        loadingMore: false,
      };
    case "fail":
      return { ...EMPTY, key: action.key, error: action.message };
    case "moreStart":
      return { ...state, loadingMore: true, error: null };
    case "more":
      return {
        ...state,
        items: [...state.items, ...dedupeTracks(action.res.items, state.items)],
        cursors: action.res.nextCursors,
        hasMore: action.res.hasMore,
        providers: action.res.providers,
        loadingMore: false,
      };
    case "moreFail":
      return { ...state, loadingMore: false, error: action.message };
    case "reset":
      return EMPTY;
  }
}

const EMPTY: FeedData = {
  key: "",
  items: [],
  cursors: {},
  hasMore: false,
  providers: [],
  error: null,
  loadingMore: false,
};

function describe(err: unknown): string {
  if (err instanceof ApiError) {
    return err.status === 429
      ? `Too many searches. Try again in ${err.retryAfter ?? 30} seconds.`
      : err.message;
  }
  return "Something went wrong while searching. Please try again.";
}

export function sourceKey(source: FeedSource | null): string | null {
  if (!source) return null;
  return source.mode === "trending"
    ? "trending"
    : `search:${JSON.stringify([source.query.query.trim(), source.query.genre, source.query.mood])}`;
}

const request = (source: FeedSource, cursors: Cursors, signal: AbortSignal) =>
  source.mode === "trending"
    ? fetchTrending(cursors, signal)
    : fetchSearch(source.query, cursors, signal);

/**
 * Loads a page of unified results and further pages on demand. `loading` is
 * derived (the stored results belong to a different source), so no state is
 * set synchronously inside the effect.
 */
export function useMusicFeed(source: FeedSource | null) {
  const key = sourceKey(source);
  const [state, dispatch] = React.useReducer(reducer, EMPTY);
  const [attempt, setAttempt] = React.useState(0);
  const sourceRef = React.useRef(source);
  const stateRef = React.useRef(state);
  React.useEffect(() => {
    sourceRef.current = source;
    stateRef.current = state;
  });

  React.useEffect(() => {
    const current = sourceRef.current;
    if (!key || !current) return;
    const controller = new AbortController();
    request(current, {}, controller.signal)
      .then((res) => dispatch({ type: "first", key, res }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        dispatch({ type: "fail", key, message: describe(err) });
      });
    return () => controller.abort();
  }, [key, attempt]);

  const retry = React.useCallback(() => {
    dispatch({ type: "reset" });
    setAttempt((n) => n + 1);
  }, []);

  const loadMore = React.useCallback(async () => {
    const current = sourceRef.current;
    const s = stateRef.current;
    if (!current || !s.hasMore || s.loadingMore) return;
    dispatch({ type: "moreStart" });
    try {
      const res = await request(current, s.cursors, new AbortController().signal);
      dispatch({ type: "more", res });
    } catch (err) {
      dispatch({ type: "moreFail", message: describe(err) });
    }
  }, []);

  const fresh = key !== null && state.key === key;
  return {
    items: fresh ? state.items : [],
    providers: fresh ? state.providers : [],
    hasMore: fresh && state.hasMore,
    loadingMore: fresh && state.loadingMore,
    // Initial load failed vs. a later page failed.
    error: fresh ? state.error : null,
    status: (key === null
      ? "idle"
      : !fresh
        ? "loading"
        : state.error && state.items.length === 0
          ? "error"
          : "ready") as "idle" | "loading" | "ready" | "error",
    loadMore,
    retry,
  };
}
