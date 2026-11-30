SEND TO CART — browser extension for Opera (also works in Chrome, Edge and Brave)

WHAT IT DOES
- On any Amazon product page, a blue "+ Add to my list" button appears in the
  bottom-right corner. Click it to save the item's name, price, photo and the
  quantity picked on the page. Clicking again on the same item adds to its quantity.
- Click the extension's icon in the toolbar to see the list with photos,
  line totals and an estimated total (before tax and shipping). You can fix a
  price, change quantities or remove items there.
- "Send to Discord" posts the list to a Discord channel, one card per item
  with its photo, price and a link. "Copy message" copies a plain-text version.

1) MAKE A DISCORD WEBHOOK (parent, about 1 minute)
   You need "Manage Webhooks" permission on the server (you have it if it's
   your server).
   a. In Discord, make a private channel for the list (e.g. #amazon-list).
   b. Click the gear next to the channel name -> Integrations -> Webhooks ->
      New Webhook.
   c. Name it if you like, then click "Copy Webhook URL".
   Keep that URL private. Anyone who has it can post in that channel.

2) INSTALL IN OPERA (on your son's computer)
   a. Unzip send-to-cart-extension.zip into a folder that will stay put
      (for example Documents\send-to-cart). Opera loads it from that folder,
      so don't delete or move it.
   b. In Opera, go to:  opera://extensions
   c. Turn on "Developer mode" (top right).
   d. Click "Load unpacked" and pick the unzipped folder (the one that
      contains manifest.json).
   e. To pin it: click the cube (Extensions) icon in Opera's toolbar and pin
      "Send to Cart".

3) SET IT UP
   a. Click the Send to Cart icon. Open "Discord settings".
   b. Paste the webhook URL and type his name, then click Save.
   c. Click "Send test message" and check that it shows up in the channel.
   Optional: tick "Clear the list after it's sent".

4) USE IT
   - Open an Amazon product page, choose size/color/quantity, then click
     "+ Add to my list". The button confirms the price it found.
   - When the list is ready, click the icon -> "Send to Discord".
   - The parent opens each card in Discord, clicks the title to open the item,
     and adds it to the Prime cart.

NOTES
- Prices are read from the page at the moment of the click, so they're
  estimates. Deals and stock change, and tax and shipping aren't included.
- If the button says "no price found" (some listings don't show one until you
  pick an option), choose the option and click again, or type the price in
  the list.
- Amazon changes its page design from time to time. If prices or photos stop
  showing up, the price-finding part (content.js) needs a small update.
- After editing any file, go to opera://extensions and click the reload
  arrow on Send to Cart.
- Works on amazon.com only.
