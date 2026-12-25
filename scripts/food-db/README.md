# Our own food database

## Releases

The server answers scans and branded searches from a release: a folder of small files made from `out/products.ndjson`, which never changes once it is there ([why](../../docs/decisions/food-data.md#our-own-food-database)). `server/src/food/database.ts` has the shape of a product (`Product`) and names the release it reads (`RELEASE`).

To refresh it, after a build:

1. `bun scripts/food-db/release.ts` checks every product and writes the release to the main checkout's `.data/food-db/release`, where local servers of every worktree read it. A product the server couldn't use stops it, with the reason. It prints the release's name, the build's date and a hash of its content.
2. `bun scripts/food-db/release.ts upload` puts it in the bucket. It uploads only what isn't there, so it can be run again after it was cut off, and deletes all releases but the last three, since the deployed server still reads an older one.
3. Set `RELEASE` to the new name, start the server, and try a few searches and scans.
4. Merge that change. The deploy switches to it, and reverting the commit goes back.

Upload before the merge: a server whose release isn't in the bucket fails every scan and search with an error that says so. A change to `server/src/food/words.ts` needs a new release too, since the names are kept as words.
