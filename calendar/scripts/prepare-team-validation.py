"""Read-only snapshot for integration checks. No checkout, merge, or write to the team repository."""
from pathlib import Path
import subprocess, shutil, json, sys
module=Path(__file__).resolve().parents[1]
repo=Path(sys.argv[1] if len(sys.argv)>1 else '/Users/heesunyoum/Documents/GitHub/closure-navigator')
target=Path(sys.argv[2] if len(sys.argv)>2 else '/Users/heesunyoum/Documents/GitHub/closure-calendar-team-validation')
if target.exists():raise SystemExit('Validation folder already exists. Reuse it; no overwrites performed.')
def git(*args):return subprocess.check_output(['git',*args],cwd=repo)
branch=git('branch','--show-current').decode().strip()
commit=git('rev-parse','HEAD').decode().strip()
files=git('ls-tree','-r','--name-only',commit).decode().splitlines()
allowed={'package.json','package-lock.json','tsconfig.json','next.config.ts','postcss.config.mjs','vitest.config.ts','.gitignore','.oxlintrc.json','AGENTS.md'}
for name in files:
    if not (name in allowed or name.startswith(('src/','public/'))):continue
    path=target/name;path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(git('show',f'{commit}:{name}'))
for path in ['components/calendar','lib/calendar']:
    shutil.copytree(module/'src'/path,target/'src'/path)
shutil.copytree(module/'src/app/calendar',target/'src/app/calendar')
shutil.copyfile(module/'integration/RoadmapCalendarPage.tsx',target/'src/components/calendar/RoadmapCalendarPage.tsx')
shutil.copyfile(module/'integration/page.tsx',target/'src/app/calendar/page.tsx')
shutil.copyfile(module/'integration/roadmap.test.ts',target/'src/lib/calendar/__tests__/roadmap-integration.test.ts')
(target/'calendar-validation-source.json').write_text(json.dumps({'source':str(repo),'branch':branch,'commit':commit,'note':'Read-only snapshot; added calendar files only.'},indent=2))
print(target)
print(f'Read-only snapshot: {branch} @ {commit}')
