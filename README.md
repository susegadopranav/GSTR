# Volt • GST Quest

A no-build quiz for friends. The complete archive contains a Quest folder, private Import.sql, instructor Review.md and Tests.md. **Publish only the contents of Quest.** The separate Pages ZIP contains exactly those public files. Keep the original archive offline. Do not drag the whole archive into GitHub. The ignore file only helps Git users.

## Folder map

    Quest/
      index.html
      .nojekyll
      .gitignore
      README.md
      css/styles.css
      js/app.js
      js/quiz.js
      js/leaderboard.js
      js/dashboard.js
      js/supabase-config.js
      data/questions.json
      database/schema.sql
      vendor/supabase.js
      vendor/LICENSE

## First deployment

1. Sign into [Supabase](https://supabase.com/dashboard). Create a free organisation and new project. Choose a nearby region, save the database password privately and wait for provisioning. Use a fresh project for this game.
2. Open SQL Editor → New query. Open Quest/database/schema.sql in a text editor, copy everything into the query and click Run once. Expect a success message. It creates a private game schema, two callable functions and one public refresh signal table. Leave game outside the exposed API schemas.
3. In Authentication → Sign In / Providers, enable anonymous sign-ins and save. These users receive individual IDs without email. See [anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous).
4. In Database → Publications, open supabase_realtime and verify public.pulse is enabled. The script adds it automatically. Keep the other game tables private. A new signal causes visible ranking screens to fetch fresh totals. A 30-second refresh also covers dropped signals and calendar boundaries. See [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes).
5. In a second SQL Editor query, paste and run **Import.sql** from beside the Quest folder once. Verify with `select count(*),min(q),max(q) from game.bank;` expecting 127, 1, 127. Public prompts load automatically from data/questions.json. The private import contains zero-based answer positions, explanations and review flags.
6. In the project Connect panel copy the project URL. Under Settings → API Keys copy the publishable key (sb_publishable_…) or the legacy anon key. Never use a secret key, service_role or database password. See [API keys](https://supabase.com/docs/guides/api/api-keys).
7. Open js/supabase-config.js in the folder you will publish. Paste the URL between the first pair of quotes and the public key between the second pair. Save as plain text with the .js extension. Those are the only configuration values.
8. Create an empty public GitHub repository, for example gst-quest. In its Quick setup section select the upload files link. Drag in the **contents** of Quest, including the subfolders. Check that index.html is at the top and Import.sql and Review.md are absent. Use GitHub Desktop if hidden files are skipped, or add .nojekyll using Add file → Create new file. Commit to main. Confirm you have permission to share the study material publicly.
9. Go to Settings → Pages → Build and deployment. Choose Deploy from a branch, main and /(root), then Save. See [GitHub Pages publishing](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
10. Wait for the Pages deployment to succeed in Actions. Open Visit site from Settings → Pages. The usual address is https://YOUR-USER.github.io/gst-quest/ with your account and repository names. Share that link. Opening index.html directly from disk can block JSON loading.
11. On phone A create a player, open Rankings and leave it visible. On computer B use the same display name with a different avatar and answer Q1 with the PDF answer. A should see two distinct entries and B should gain 100 XP without reloading. Confirm the update arrives before the polling interval. Switch periods, reload B and resume at Q2. Complete a level and replay it to check XP stays fixed. If no update arrives check the publication, project URL, browser network errors and whether the project is paused.
12. For a new edition, duplicate the project files and use a fresh Supabase project so prior attempts stay consistent. Edit questions.json with a plain text editor using the existing structure. Use consecutive IDs starting at 1, four options per item and level equal to ID divided by ten rounded up. Add a matching row to the private import for every ID in the form (128,2,'Explanation here.',false). Positions 0 to 3 mean a to d. Double any apostrophes inside SQL text. Separate rows with commas and end the last row with a semicolon. Use true to display a review warning. Update the landing count in app.js and any affected training labels if changing bank size. Repeat deployment with the new credentials. Avoid editing a live season in place, especially a short last level.

## Rules and limits

Campaign awards 100 per correct response, plus 50, 100 and 250 on first reaching streaks of 3, 5 and 10 within each level. Ten correct earns another 200. A seven-item perfect finish earns 850. First Blood uses campaign question one. Halfway uses attempted campaign items. Practice updates learning history and the vault without changing ranked stats. One later correct answer clears a mistake. The vault can reopen if missed again. Dashboard review retains past campaign feedback.

The board uses UTC midnight and Monday midnight for XP. Lifetime campaign accuracy and completed levels break ties, then player ID. Names and avatars are public. Use nicknames. Resume depends on the same browser profile and website origin. Clearing site data, leaving private browsing or starting over can permanently lose access. Another device gets its own identity.

The private answer key and event history have no client table access. The server checks the signed-in user, locks that player's row, verifies order, calculates XP and enforces unique competitive attempts. Only submitted feedback is returned. Exposing the private import would let anyone look up answers. Practice, multiple accounts and sharing answers can still reveal solutions. Use this for friendly competition. Anonymous account creation and repeated play consume quotas. The app reads full player history and the full board, so monitor usage for larger groups. No bot challenge is wired in. See [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

Source material is the supplied GST E-Filing Question Bank, compiled by Dr. Balaji N. P. and Dr. Vijayakumar. Original option letters stay attached when shuffled. Review flags indicate where the supplied scoring may differ from practical guidance. This is exam practice. Check applicable official rules before filing. The bundled Supabase JS client is version 2.121.0 with its license in vendor.
