import { exCommand } from "./ex.js";
import { monsterCommand } from "./monster.js";
import { progressCommand } from "./progress.js";
import { scheduleCommand } from "./schedule.js";
import { searchCommand } from "./search.js";

export const allCommands = [
  exCommand,
  monsterCommand,
  searchCommand,
  scheduleCommand,
  progressCommand,
];

export const commandMap = new Map(allCommands.map((cmd) => [cmd.data.name, cmd]));
