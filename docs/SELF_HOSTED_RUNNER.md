# Nightly data refresh on your own computer

The **Refresh NBA snapshots** workflow pulls fresh standings, clutch stats and
league leaders from stats.nba.com every morning and commits them, which
redeploys the site. stats.nba.com blocks GitHub's servers, so the job runs on
**your computer** instead, through a GitHub "self-hosted runner". The runner is
a small background program that waits for jobs from this repo and runs them.

This takes about 15 minutes, once.

---

## Before you start: one security setting (do this first)

This repo is **public**. A runner on your computer runs whatever a workflow
tells it to, and anyone can open a pull request from a fork that includes a
workflow. GitHub won't run fork pull requests from outsiders without your
approval, as long as this setting is on:

1. Repo **Settings → Actions → General**.
2. Under **Approval for running fork pull request workflows from contributors**,
   choose the strictest option, **Require approval for all external contributors**
   (older wording: "all outside collaborators"). Click **Save**.

From then on, never approve a workflow run on a stranger's pull request. That
is the one way someone could run code on your machine.

(If you'd rather not have this at all, making the repo private removes the
risk entirely.)

---

## Windows

### 1. Install Python and Git (skip what you already have)

- **Python 3.12 or 3.13** from <https://www.python.org/downloads/windows/>.
  In the installer, tick **Add python.exe to PATH**, then choose
  **Customize installation** and tick **Install Python for all users**.
  "All users" matters: the runner runs as a background service under its own
  account, and it can't see a Python installed only for you.
- **Git** from <https://git-scm.com/download/win>, with the default options.

Check in a new PowerShell window:

```powershell
python --version   # 3.12.x or 3.13.x
git --version
```

### 2. Register the runner

1. On GitHub: repo **Settings → Actions → Runners → New self-hosted runner**,
   and pick **Windows / x64**.
2. Open **PowerShell as Administrator** and run the **Download** commands that
   page shows, but create the folder as `C:\actions-runner` (the page's
   default). Keep the path free of spaces; the workflow relies on that.
3. Run the **Configure** command from that page. It looks like
   `./config.cmd --url https://github.com/anith-5/nba --token <TOKEN>`.
   Answer the prompts like this:
   - Runner group: press Enter
   - Runner name: anything, e.g. `home-pc`
   - **Additional labels: `hoopiq-home`** (this exact text; the workflow
     only runs on a runner with this label)
   - Work folder: press Enter
   - **Run the runner as a service? `Y`**
   - Service account: press Enter (the default is fine)

The token on that page expires after an hour. If it does, reload the page for
a new one.

### 3. Keep the computer awake

The job runs at **6:00 AM Eastern**. If the computer is asleep then, the run
waits in the queue for up to 24 hours and starts as soon as the machine wakes.
So it only has to be on at some point each day. If you want it on time,
go to **Settings → System → Power** and set sleep to **Never** when plugged in.

---

## Mac

1. Install **Python 3.12 or 3.13** from <https://www.python.org/downloads/macos/>.
   The Python that comes with macOS is too old for this project. Check with
   `python3 --version`.
2. GitHub: **Settings → Actions → Runners → New self-hosted runner → macOS**.
   Run the Download commands in Terminal, then the Configure command, with
   **Additional labels: `hoopiq-home`**.
3. Install it as a background service, from the runner folder:
   ```bash
   ./svc.sh install
   ./svc.sh start
   ```
4. A Mac on battery sleeps a lot. The run waits up to 24 hours for it, as
   above.

---

## Check that it works

1. Back on **Settings → Actions → Runners**, your runner should show **Idle**
   with a green dot.
2. Go to the **Actions** tab → **Refresh NBA snapshots** → **Run workflow**.
3. The first run takes a few minutes (it installs the Python packages). Every
   step should go green, and a commit called "Refresh NBA snapshots
   <date>" should appear on `main`. The site picks it up on the next deploy.

## If something goes wrong

| What you see | What it means |
|---|---|
| Job stuck on "Waiting for a runner" | The runner is offline (computer off or asleep, or the service stopped), or it is missing the `hoopiq-home` label. |
| `'python' is not recognized` / `No such file` on "Create virtualenv" | Python isn't on the PATH the service sees. Reinstall it "for all users" with "Add to PATH", then restart the runner: **Services** app → *GitHub Actions Runner* → Restart. |
| Red X on "Can this runner reach stats.nba.com?" | NBA.com didn't answer. Usually temporary; it will retry tomorrow. If it keeps failing, NBA.com may be blocking your network (some VPNs and work networks are). |
| Red X on "Sanity-check the snapshots" | NBA.com answered with partial data, so nothing was committed and the site keeps yesterday's numbers. That's working as intended. |

To remove the runner later: **Settings → Actions → Runners → (your runner) →
Remove**, and follow the commands it shows.
