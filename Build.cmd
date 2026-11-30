@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22.12 or later first. & exit /b 1)
where pnpm >nul 2>nul || (echo Install pnpm 10.13.0: npm install -g pnpm@10.13.0 & exit /b 1)
if exist pnpm-lock.yaml (
  call pnpm install --frozen-lockfile || exit /b 1
) else (
  call pnpm install --no-frozen-lockfile || exit /b 1
)
call pnpm release:verify || exit /b 1
echo Automated QA succeeded. Load .output\chrome-mv3 on a test profile.
echo Run docs\RELEASE_ACCEPTANCE.md before using production data. This is not a stable release.
exit /b 0
