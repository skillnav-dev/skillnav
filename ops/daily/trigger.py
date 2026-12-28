import subprocess
import time
from check import today, missing

REPO = 'skillnav-dev/skillnav'


def dispatch(workflow, *args):
    try:
        subprocess.run(['gh', 'workflow', 'run', workflow, '-R', REPO,
                        '--ref', 'main', *args], timeout=45, check=True)
    except (subprocess.SubprocessError, OSError) as exc:
        print('Dispatch uncertain:', exc, flush=True)


def run():
    day = today()
    for minute in range(16):
        if minute:
            time.sleep(60)
        if day != today():
            raise SystemExit('Date changed')
        failed = missing(day)
        if not failed:
            return
        # Never repeat a write merely because a public cache is lagging.
        if minute == 0 or (minute == 6 and len(failed) == 4):
            dispatch('generate-daily.yml', '-f', 'digest_date=' + day)
    dispatch('daily-watch.yml')
    raise SystemExit('Issue not fully public')


if __name__ == '__main__':
    run()
