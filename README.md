# Send to Cart

Lets a teen build an Amazon shopping list and send it to a parent who has Prime, so the parent can add the items to their own cart.

## `extension/` (main tool)

A browser extension for Opera, Chrome, Edge or Brave.

- Adds a **+ Add to my list** button to amazon.com product pages that saves the item's name, price, photo and quantity.
- The toolbar pop-up shows the list with line totals and an estimated total (before tax and shipping).
- **Send to Discord** posts the list to a private channel through a webhook, one card per item. **Copy message** gives a plain-text version.

**Download the latest ZIP from [Releases](../../releases/latest).** Install and setup steps are in [`extension/README.txt`](extension/README.txt). In short: unzip it, open `opera://extensions`, turn on Developer mode, click **Load unpacked**, pick the unzipped `send-to-cart` folder, then paste a Discord webhook URL into the extension's settings.

Prices are read from the page when an item is added, so they're estimates. If Amazon changes its page layout, the selectors in `extension/content.js` may need updating.

## `web-page/` (no-install version)

A single HTML page: paste Amazon links or Share text, type prices, and copy a message (text or Discord format) with one link per item. It saves the list in the browser's local storage. Open `index.html` directly, or host it with GitHub Pages.

## Why not one "add everything to cart" link?

Amazon's old `gp/aws/cart/add.html` link came up with an empty cart when we tested it, and there's no public cart API (the Creators API only covers catalog data). So the parent adds items one by one from the links.

## Making a new release

1. Bump `version` in `extension/manifest.json` (for example `1.0.1`) and commit.
2. On GitHub, open **Actions → Release extension → Run workflow** (or push a matching tag, `git tag v1.0.1 && git push origin v1.0.1`).

The workflow reads the version from the manifest, zips the extension and publishes release `v<version>`. It stops if that release already exists.
