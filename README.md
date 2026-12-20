# AiSkills

Free AI skills and plugins for Claude, ChatGPT, Copilot, Gemini and Cursor.

This repo holds two things:

| Folder | What it is |
|---|---|
| `skills/`, `plugins/`, `.claude-plugin/` | The skills and Claude Code plugins themselves |
| `web/` | The website (React + Vite + Tailwind + Supabase, deployed on Vercel) |
| `supabase/` | Database schema, security rules and sample data |

## Install a skill

From the terminal (Claude Code, Codex, Copilot CLI, Cursor and other agents):

```bash
npx skills add kyletechph/aiskills --skill motion-prompter
```

List every skill:

```bash
npx skills add kyletechph/aiskills --list
```

Or download a .zip from the website, or directly:
`https://github.com/kyletechph/aiskills/releases/latest/download/<skill-name>.zip`

## Install a plugin (Claude Code)

```
/plugin marketplace add kyletechph/aiskills
/plugin install motion-studio-kit@aiskills
```

## Add a skill

1. Create `skills/<category>/<skill-name>/SKILL.md`. The folder name is the skill's slug: lowercase letters, numbers and dashes.
2. Start the file with frontmatter:

   ```markdown
   ---
   name: skill-name
   description: "What it does and when the AI should use it."
   ---
   ```

   `name` must match the folder name. Quote the description if it contains a colon.
3. Optional folders: `references/`, `assets/`, `scripts/`. A `scripts/` folder shows an "Includes scripts" warning on the site.
4. Check it locally: `pip install pyyaml && python3 scripts/skills_tool.py validate`
5. Push to `main`. The **Skills** workflow validates everything and uploads `<skill-name>.zip` to the `latest` release.
6. In the admin, go to **Skills → New skill**, type `<category>/<skill-name>`, and publish.

Plugins work the same way under `plugins/<plugin-name>/` with a `.claude-plugin/plugin.json`, and must be listed in `.claude-plugin/marketplace.json`.

## Website

```bash
cd web
npm install
npm run dev
```

Without Supabase settings the site runs on built-in sample data (the content from the Figma file), and the admin at `/admin` accepts any email and password. Changes are kept in memory.

Other pages and scripts:

- `/dev/components` (dev server only): every UI component and variant.
- `npm run build`: type-check and build.
- `npm run lint`: oxlint.
- `npm run seed:gen`: regenerate `supabase/seed.sql` and `supabase/seed-sample-skills.sql` from `web/src/data/placeholder.ts`.

### Connect Supabase

1. Create a Supabase project.
2. Run every file in `supabase/migrations/` in the SQL editor, oldest first (or `supabase db push`). They create the tables, row-level security, the `skill_stats` view, the admin dashboard functions and the storage buckets.
3. Run `supabase/seed.sql`. It adds the AIs and categories only, no skills. Safe to re-run.
4. Optional: run `supabase/seed-sample-skills.sql` for the demo skills and plugins. Skip it if you'll add your own in the admin.
5. **Authentication → Sign In / Providers**: turn off "Allow new users to sign up".
6. **Authentication → Users → Add user**: create your admin account with email and password.
7. Make that user the admin (SQL editor):

   ```sql
   insert into public.app_admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```

8. Copy `web/.env.example` to `web/.env` and fill in the project URL and the **anon** key (Project settings → API). Never use the service-role key in the website.

Security model: visitors can read published skills, enabled AIs, categories and aggregate counts, and can only insert anonymous events (type, skill, AI, time; no IP or personal data). Everything else needs a signed-in user listed in `app_admins`.

### Deploy on Vercel

1. Import the repo and set **Root Directory** to `web`.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables.
3. Deploy. `web/vercel.json` handles client-side routing and caching headers.

## Design

The UI follows the AiSkills Figma file. Design tokens (colors, spacing, radius, type styles) are CSS variables in `web/src/index.css`, mapped into the Tailwind theme with the same names. Dark is the default; the theme toggle switches to light and remembers the choice.
