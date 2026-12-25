/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as colorSets from "../colorSets.js";
import type * as colors from "../colors.js";
import type * as crons from "../crons.js";
import type * as floor from "../floor.js";
import type * as limits from "../limits.js";
import type * as line from "../line.js";
import type * as mic from "../mic.js";
import type * as names from "../names.js";
import type * as pagePicture from "../pagePicture.js";
import type * as pictures from "../pictures.js";
import type * as question from "../question.js";
import type * as report from "../report.js";
import type * as rooms from "../rooms.js";
import type * as words from "../words.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  colorSets: typeof colorSets;
  colors: typeof colors;
  crons: typeof crons;
  floor: typeof floor;
  limits: typeof limits;
  line: typeof line;
  mic: typeof mic;
  names: typeof names;
  pagePicture: typeof pagePicture;
  pictures: typeof pictures;
  question: typeof question;
  report: typeof report;
  rooms: typeof rooms;
  words: typeof words;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  staticHosting: import("@convex-dev/static-hosting/_generated/component.js").ComponentApi<"staticHosting">;
};
