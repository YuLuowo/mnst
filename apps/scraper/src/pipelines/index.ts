import type { PipelineName } from "@mnst/core";
import type { ScraperPipeline } from "../core/pipeline.js";
import { endgameQuestsPipeline } from "./endgame-quests.pipeline.js";
import { eventsPipeline } from "./events.pipeline.js";
import { exQuestPipeline } from "./ex-quest.pipeline.js";
import { monsterDetailPipeline } from "./monster-detail.pipeline.js";
import { monsterPipeline } from "./monster.pipeline.js";
import { questTierPipeline } from "./quest-tier.pipeline.js";
import { schedulePipeline } from "./schedule.pipeline.js";
import { syncArtworksPipeline } from "./sync-artworks.pipeline.js";
import { syncImagesPipeline } from "./sync-images.pipeline.js";
import { zekkyuQuestPipeline } from "./zekkyu-quest.pipeline.js";

export const pipelines: Record<PipelineName, ScraperPipeline> = {
  monster: monsterPipeline,
  "monster-detail": monsterDetailPipeline,
  "sync-images": syncImagesPipeline,
  "sync-artworks": syncArtworksPipeline,
  schedule: schedulePipeline,
  "ex-quest": exQuestPipeline,
  "quest-tier": questTierPipeline,
  "zekkyu-quest": zekkyuQuestPipeline,
  events: eventsPipeline,
  "endgame-quests": endgameQuestsPipeline,
};
