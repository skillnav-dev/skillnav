import unittest
from unittest.mock import patch
import trigger
from check import missing


class TestDaily(unittest.TestCase):
    @patch('trigger.time.sleep')
    @patch('trigger.dispatch')
    @patch('trigger.missing')
    def test_retry(self, probe, send, sleep):
        probe.side_effect = [['x'] * 4] * 7 + [[]]
        trigger.run()
        self.assertEqual(send.call_count, 2)

    @patch('trigger.time.sleep')
    @patch('trigger.dispatch')
    @patch('trigger.missing')
    def test_cache_lag(self, probe, send, sleep):
        probe.return_value = ['rss']
        with self.assertRaises(SystemExit):
            trigger.run()
        self.assertEqual(send.call_count, 2)
        send.assert_called_with('daily-watch.yml')

    @patch('trigger.dispatch')
    @patch('trigger.missing', return_value=[])
    def test_existing(self, probe, send):
        trigger.run()
        send.assert_not_called()

    def test_fallback(self):
        day = '2026-12-28'
        pages = {'/daily': 'href="/daily/2026-12-28"', '/daily/' + day: '<h1>Title</h1>' + day,
                 '/api/rss/daily': '<rss><channel><item><link>https://skillnav.dev/daily/2026-12-28</link></item></channel></rss>',
                 '/api/skill/query?type=brief': '{"date":"2026-12-28","is_fallback":true,"freshness":"previous_issue"}'}
        self.assertEqual(missing(day, pages.get), ['/api/skill/query?type=brief'])
