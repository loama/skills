import { die, helpIfAsked, run } from "./lib/util";
import { takeShots } from "./lib/shots";

const USAGE = `usage: bun shots.ts <baseUrl> <outDir> <routes...>   (full-page JPEGs at 375 and 1440 after a lazy-load scroll; names <route-slug>-<width>.jpg)`;

run(async () => {
  const argv = process.argv.slice(2);
  helpIfAsked(argv, USAGE);
  const [baseUrl, outDir, ...routes] = argv;
  if (!baseUrl || !outDir || !routes.length) die(USAGE);
  try {
    new URL(baseUrl);
  } catch {
    die(`invalid baseUrl: ${baseUrl}`);
  }
  const files = await takeShots(baseUrl, outDir, routes);
  console.log(JSON.stringify(files, null, 2));
});
