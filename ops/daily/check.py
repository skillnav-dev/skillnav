"""Verify the public issue, including stale caches. No credentials required."""
import datetime as dt
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from zoneinfo import ZoneInfo

BASE = 'https://skillnav.dev'


def today():
    return dt.datetime.now(ZoneInfo('Asia/Shanghai')).date().isoformat()


def fetch(path):
    request = urllib.request.Request(BASE + path, headers={'User-Agent': 'SkillNav-Monitor/1'})
    with urllib.request.urlopen(request, timeout=15) as response:
        return response.read().decode()


def missing(day, get=fetch):
    detail = '/daily/' + day
    def check(path):
        try:
            body = get(path)
            if path == '/daily':
                return 'href="' + detail + '"' in body
            if path == detail:
                return day in body and bool(re.search(r'<h1[^>]*>[^<]+', body))
            if path == '/api/rss/daily':
                return ET.fromstring(body).findtext('./channel/item/link') == BASE + detail
            data = json.loads(body)
            return data['date'] == day and data['is_fallback'] is False and data['freshness'] == 'today'
        except Exception as exc:
            print(path, type(exc).__name__, flush=True)
            return False

    paths = ['/daily', detail, '/api/skill/query?type=brief', '/api/rss/daily']
    with ThreadPoolExecutor(4) as pool:
        failed = [p for p, ok in zip(paths, pool.map(check, paths)) if not ok]
    print(day, 'missing:', failed, flush=True)
    return failed


if __name__ == '__main__':
    sys.exit(bool(missing(today())))
