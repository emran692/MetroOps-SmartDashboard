// src/convex/React.js — FINAL version (stops blinking loops)
import { useRef } from "react";

const EMPTY = Object.freeze({});

// stable no-op async function
const STABLE_FN = async () => EMPTY;

// ✅ useQuery always returns same safe object
export function useQuery() {
  const ref = useRef(EMPTY);
  return ref.current;
}

// ✅ useMutation returns safe function
export function useMutation() {
  const fn = useRef(STABLE_FN);
  return fn.current;
}

// ✅ useAction returns safe function
export function useAction() {
  const fn = useRef(STABLE_FN);
  return fn.current;
}

// ✅ mock API: returns harmless empty object or function
export const api = new Proxy(
  {},
  {
    get: () => new Proxy({}, { get: () => STABLE_FN }),
  }
);
