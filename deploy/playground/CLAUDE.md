# deploy/playground

Static API playground page served by Caddy at `/playground/`: plain HTML, CSS and JavaScript, no build step, no libraries; mounted read-only into the Caddy container.

- `index.html`: page layout: account, money, history and "try wrong things" controls on the left, the request log on the right; loads the two files below from the same site.
- `app.js`: all behaviour: sign-in with a random demo user (token kept in a variable only), money calls with an `Idempotency-Key`, repeat with the same key, 10 identical requests at once, a burst of 25, history paging, deliberate bad calls; every answer is shown as text in the log.
- `style.css`: layout and colours (green, orange and red entry borders; one column on phones).
