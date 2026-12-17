# Working on this repository

This is the code for www.kahanikeepers.com. The people you work with here are often not
programmers: explain what you are doing in plain words, avoid jargon, and never assume
they know Git, GitHub or the terminal. Do the technical steps for them.

## What is live

- `website/` is the live site, exactly as served. Everything else is tooling and notes.
- Every change that reaches the `main` branch goes live on kahanikeepers.com within a few
  minutes (GitHub Pages, see `.github/workflows/pages.yml`).
- `main` is protected: changes reach it through a pull request that the owner approves.

## How to make a change (follow this every time)

First check who is signed in: `gh api user -q .login`.

If it is anyone other than `karangour` (the owner):

1. Make sure the work starts from the latest site: `git switch main && git pull`.
2. Make a new branch with a short, clear name for this change, e.g. `git switch -c fix-team-photo`.
   One branch per change; never reuse an old one for something new.
3. Make the change, then preview it (see below) and show the person what it looks like.
4. Commit with a short plain-English message and push the branch: `git push -u origin <branch>`.
5. Open a pull request with `gh pr create`, describing the change in plain words, and give
   the person the link. Tell them it goes live once Karan approves and merges it.
6. Never push to `main`, never merge pull requests, and never change repository settings.

If it is `karangour`, he may ask you to push straight to `main`; that is fine for him.

If Git or GitHub isn't set up on this computer yet, set it up for the person: install what's
missing, run `gh auth login` (they sign in themselves in the browser) and clone
`https://github.com/karangour/kahanikeepers`.

## Previewing

Start the `site` server from `.claude/launch.json` and open the changed page. Check it at a
phone size and a computer size before calling anything done. Add `?mute=1` to the address
when testing the book or the audio companion (`website/*/book/`, `website/*/av/`) so they
stay silent.

## Rules

- Never commit passwords, API keys, tokens or private personal details. The repository is
  public: anyone can read everything in it, including its history.
- In text that appears on the site, don't use long dashes (em or en dashes); use a plain
  hyphen, a comma or a full stop instead.
- Folder and file names inside `website/` are lowercase with underscores and no spaces,
  because they become web addresses.
- Only web-ready files go in `website/` (sized images, chosen audio clips). Design files,
  raw recordings and transcripts stay out of the repository.
- Keep each pull request to one change, so it is easy to review.
