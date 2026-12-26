import type { SetConfig, Template } from "@/core/types";
import set19Json from "./set19.json";
import templatesJson from "./templates.json";

// JSON imports widen literals such as "front" to string. config.test.ts checks the values.
export const set19 = set19Json as SetConfig;
export const templates: Template[] = templatesJson;
