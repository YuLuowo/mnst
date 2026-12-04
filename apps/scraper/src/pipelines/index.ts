import type { PipelineName } from "@mnst/core";
import type { ScraperPipeline } from "../core/pipeline.js";
import { exQuestPipeline } from "./ex-quest.pipeline.js";
import { monsterPipeline } from "./monster.pipeline.js";
import { questTierPipeline } from "./quest-tier.pipeline.js";
import { schedulePipeline } from "./schedule.pipeline.js";
import { syncImagesPipeline } from "./sync-images.pipeline.js";
import { zekkyuQuestPipeline } from "./zekkyu-quest.pipeline.js";

export const pipelines: Record<PipelineName, ScraperPipeline> = {
  monster: monsterPipeline,
  "sync-images": syncImagesPipeline,
  schedule: schedulePipeline,
  "ex-quest": exQuestPipeline,
  "quest-tier": questTierPipeline,
  "zekkyu-quest": zekkyuQuestPipeline,
};
