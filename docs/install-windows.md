# Installing Document Q&A on Windows (10 or 11)

This guide uses PowerShell and needs no `make`. Total time: about 30 minutes plus downloads (the local AI models are about 6 GB).

It was written from the project scripts and has not been run on a Windows machine yet. If a step fails, the Troubleshooting table at the end lists the likely causes.

## 0. What you need on the computer

| Part           | Minimum                                  | Why                                                                                                |
| -------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Windows        | 10 (64-bit, version 2004 or newer) or 11 | Docker Desktop needs it                                                                            |
| RAM            | 8 GB, 16 GB is comfortable               | Docker, the database and the local model all run at the same time                                  |
| Disk           | 15 GB free                               | Docker images, the database and about 6 GB of Ollama models                                        |
| Virtualization | Enabled in BIOS/UEFI                     | Docker Desktop runs inside WSL 2. Check: Task Manager, Performance, CPU, "Virtualization: Enabled" |

A laptop such as an ASUS ROG with an Intel i7, 16 GB RAM and an NVIDIA GPU with 8 GB VRAM is enough for the local model preset. Ollama uses the GPU when it supports it and falls back to the processor otherwise; if answers are very slow, use the lighter model in step 6.

## 1. Install the tools

Open **PowerShell** (Start menu, type `PowerShell`). Windows 10 and 11 include `winget`. Run these one by one and accept the prompts:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
winget install Docker.DockerDesktop
winget install Ollama.Ollama
```

Then **close PowerShell and open a new one** so the new programs are found, and install yarn 1 (the backend uses it):

```powershell
npm install -g yarn@1.22.22
```

Skip Ollama if you only want the offline preset or OpenAI.

Docker Desktop asks to enable WSL 2 on first start. Accept, restart Windows if it asks, then start **Docker Desktop** and wait until it says "Engine running".

Check everything:

```powershell
node -v
git --version
yarn -v
docker compose version
```

`node -v` must show 20.19 or newer, `yarn -v` must show 1.22.22.

## 2. Get the code

```powershell
git clone https://github.com/OWNER/document-qa.git
cd document-qa
```

Use a folder without spaces or cloud sync, for example `C:\Projects`. Do not put it inside OneDrive.

## 3. Choose how the app gets its AI

```powershell
npm run env:use -- ollama
```

This creates the `.env` file. Other choices: `fake` (offline, no downloads, only quotes passages) and `openai` (then paste your key into `.env`). If `.env` already exists, add `--force` to replace it. You can also change the model later in the app (**Models** button).

## 4. Download the local models (Ollama preset only)

Ollama starts by itself after install (a llama icon near the clock). In PowerShell:

```powershell
ollama pull bge-m3
ollama pull qwen2.5:7b
ollama list
```

The first model searches, the second writes the answers. On 8 GB RAM or a slow processor, use `ollama pull qwen2.5:3b` instead of the second one and choose it in the app under **Models**, Local.

## 5. Start the database and the parser

Docker Desktop must be running:

```powershell
docker compose up -d --wait db parser
```

The first run builds the parser image, which takes a few minutes. Both containers must end as `healthy`.

## 6. Start the backend (PowerShell window 1)

```powershell
cd backend
yarn install
yarn db:setup
yarn dev
```

Check: open http://localhost:4000/api/health in the browser. It should say `"status":"ok"`. Leave this window open.

## 7. Start the frontend (PowerShell window 2)

Open a new PowerShell window in the project folder:

```powershell
cd frontend
npm install
npm run dev
```

Open **http://127.0.0.1:3000**. The **Quick guide** button in the header explains the first steps.

## 8. Try it

1. Ask the built-in "About this demo" document: _What is this app for?_
2. Upload a PDF, DOCX, TXT, MD, Excel or image file (up to 10 MB), wait for **Ready**, and ask about it.
3. Open the **Models** menu next to the question box. With Ollama your models are listed under Local.

## 9. Stop and start again

- Stop: `Ctrl+C` in both windows, then in the project folder `docker compose down`. Documents are kept in a Docker volume.
- Start again: Docker Desktop and Ollama running, then steps 5, 6 and 7 (without `yarn install` and `npm install`).
- Start from zero (deletes all documents): `docker compose down -v`, then step 5.

## Troubleshooting

| What you see                                         | Cause and fix                                                                                                                                                                                                                     |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `winget` is not recognized                           | Update "App Installer" in the Microsoft Store, or install the tools from nodejs.org, git-scm.com, docker.com and ollama.com                                                                                                       |
| `node`, `yarn` or `docker` is not recognized         | Close PowerShell and open a new one. Still failing: restart Windows                                                                                                                                                               |
| `yarn` cannot be loaded, running scripts is disabled | Run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`                                                                                                                                                                   |
| Docker says WSL 2 or virtualization is missing       | Enable virtualization in BIOS/UEFI, run `wsl --install` in an administrator PowerShell, restart                                                                                                                                   |
| `Cannot connect to the Docker daemon`                | Docker Desktop is not running. Start it and wait for "Engine running"                                                                                                                                                             |
| `port is already allocated`                          | Change `POSTGRES_PORT` and the port in `DATABASE_URL` in `.env`                                                                                                                                                                   |
| `Unsupported engine`                                 | Node is older than 20.19. Run `winget upgrade OpenJS.NodeJS.LTS`                                                                                                                                                                  |
| The page says "Network error"                        | The backend is not running. Check http://localhost:4000/api/health                                                                                                                                                                |
| Local models are not listed                          | Ollama is not running or `ollama list` is empty. Pull the models (step 4), then reopen the menu                                                                                                                                   |
| Strange module errors after a failed install         | Backend: `Remove-Item -Recurse -Force node_modules, dist`, then `yarn install`. Frontend: `Remove-Item -Recurse -Force node_modules, .next`, then `npm install` (the `npm run clean` script uses `rm` and is for macOS and Linux) |
| Very slow answers                                    | Use `qwen2.5:3b`, or close other programs. 16 GB RAM is recommended                                                                                                                                                               |
