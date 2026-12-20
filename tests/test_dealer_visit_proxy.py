"""Exercise the PHP form handler with a fake cURL transport."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
STUB = r'''<?php
$_POST = json_decode(getenv('TEST_POST') ?: '{}', true);
$_FILES = json_decode(getenv('TEST_FILES') ?: '{}', true);
$_SERVER['REQUEST_METHOD'] = 'POST';
$_SERVER['CONTENT_LENGTH'] = $_POST ? 1 : 0;
$_SERVER['REMOTE_ADDR'] = '127.0.0.1';
function curl_init($url) { $GLOBALS['mock_url'] = $url; return 1; }
function curl_setopt_array($handle, $options) { $GLOBALS['mock_options'] = $options; return true; }
function curl_exec($handle) {
    fwrite(STDERR, 'CAPTURE=' . json_encode(['url' => $GLOBALS['mock_url'], 'payload' => json_decode($GLOBALS['mock_options'][CURLOPT_POSTFIELDS] ?? 'null', true)]) . "\n");
    return getenv('TEST_REPLY');
}
function curl_getinfo($handle, $field) { return (int) getenv('TEST_STATUS'); }
function curl_error($handle) { return ''; }
function curl_close($handle) {}
function is_uploaded_file($filename) { return is_file($filename); }
register_shutdown_function(function() { echo "\n__STATUS__" . http_response_code(); });
require __DIR__ . '/site/submit-request.php';
'''


class VisitProxyTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='bodrbo-visit-test-')
        self.addCleanup(self.tmp.cleanup)
        root = Path(self.tmp.name)
        (root / 'site').mkdir()
        for name in ('submit-request.php', 'dealer-visit-functions.php'):
            shutil.copyfile(ROOT / name, root / 'site' / name)
        (root / 'runner.php').write_text(STUB)
        (root / 'config.php').write_text("<?php return ['endpoint'=>'https://business.test/api/integrations/tuning-leads','secret'=>'fixture-only-secret'];")
        self.root = root

    def run_proxy(self, post=None, reply=None, status=201, files=None):
        env = dict(os.environ, TEST_POST=json.dumps(post or {}),
                   TEST_REPLY=json.dumps(reply or {}), TEST_STATUS=str(status),
                   TEST_FILES=json.dumps(files or {}), BODRY_BUSINESS_INTEGRATION_CONFIG=str(self.root / 'config.php'))
        functions = 'curl_init,curl_setopt_array,curl_exec,curl_getinfo,curl_error,curl_close,is_uploaded_file'
        result = subprocess.run(['php', '-n', '-d', 'disable_functions=' + functions, str(self.root / 'runner.php')],
                                env=env, text=True, capture_output=True)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        body, _, code = result.stdout.partition('\n__STATUS__')
        captures = [json.loads(line[len('CAPTURE='):]) for line in result.stderr.splitlines() if line.startswith('CAPTURE=')]
        return int(code), json.loads(body), captures

    def visit(self, **changes):
        return dict(request_id='visit-test-0001', name='Тест', phone='+79210000000', boat_model='GX Maran',
                    boat_profile_id='', message='Покажите кокпит', source_url='https://bodrbo-tuning.ru/lodki-xmaran/gx-maran/',
                    form_type='dealer_visit', visit_date='2026-12-20', **changes)

    def ack(self):
        return dict(ok=True, order_id=23, event_id=41, visit_date='2026-12-20')

    def test_booking_uses_visit_endpoint_and_omits_empty_profile(self):
        status, body, calls = self.run_proxy(self.visit(), self.ack())
        self.assertEqual(status, 202)
        self.assertTrue(body['ok'])
        self.assertEqual(body['visit'], {'date': self.ack()['visit_date']})
        self.assertTrue(calls[0]['url'].endswith('/dealer-visits'))
        self.assertEqual(calls[0]['payload']['visit_date'], '2026-12-20')
        self.assertNotIn('slot_id', calls[0]['payload'])
        self.assertNotIn('boat_profile_id', calls[0]['payload'])

    def test_idempotent_ack_is_accepted(self):
        status, _, _ = self.run_proxy(self.visit(), dict(self.ack(), duplicate=True), status=200)
        self.assertEqual(status, 202)

    def test_conflicting_request_is_reported(self):
        message = 'Этот идентификатор уже использован для другой заявки.'
        status, body, _ = self.run_proxy(self.visit(), dict(ok=False, message=message), status=409)
        self.assertEqual(status, 409)
        self.assertEqual(body['message'], message)

    def test_invalid_date_never_reaches_business(self):
        data = self.visit()
        data['visit_date'] = '2026-02-30'
        status, _, calls = self.run_proxy(data)
        self.assertEqual(status, 422)
        self.assertEqual(calls, [])

    def test_acknowledged_date_must_match_calendar(self):
        status, body, _ = self.run_proxy(self.visit(), dict(self.ack(), visit_date='2026-12-21'))
        self.assertEqual(status, 502)
        self.assertFalse(body['ok'])

    def test_old_lead_ack_cannot_confirm_visit(self):
        status, body, _ = self.run_proxy(self.visit(), dict(ok=True, order_id=23))
        self.assertEqual(status, 502)
        self.assertFalse(body['ok'])

    def test_delivery_goes_to_dealer_and_adds_city(self):
        data = self.visit()
        data.update(form_type='dealer_enquiry', request_purpose='delivery', delivery_city='Москва', message='Нужен прицеп')
        status, _, calls = self.run_proxy(data, dict(ok=True, order_id=23, event_id=41))
        self.assertEqual(status, 202)
        self.assertTrue(calls[0]['url'].endswith('/dealer-leads'))
        self.assertIn('Город доставки: Москва', calls[0]['payload']['message'])
        self.assertIn('Нужен прицеп', calls[0]['payload']['message'])

    def test_delivery_requires_city(self):
        data = self.visit()
        data.update(form_type='dealer_enquiry', request_purpose='delivery')
        status, _, calls = self.run_proxy(data)
        self.assertEqual(status, 422)
        self.assertEqual(calls, [])

    def test_service_enquiry_keeps_tuning_endpoint(self):
        data = self.visit()
        data['form_type'] = ''
        status, _, calls = self.run_proxy(data, dict(ok=True, order_id=23))
        self.assertEqual(status, 202)
        self.assertTrue(calls[0]['url'].endswith('/tuning-leads'))

    def test_boat_callback_goes_to_dealer_without_requiring_model(self):
        data = self.visit()
        data.update(form_type='dealer_callback', name='', boat_model='')
        status, _, calls = self.run_proxy(data, dict(ok=True, order_id=23, event_id=41))
        self.assertEqual(status, 202)
        self.assertTrue(calls[0]['url'].endswith('/dealer-leads'))
        self.assertEqual(calls[0]['payload']['name'], 'Обратный звонок')
        self.assertEqual(calls[0]['payload']['form_type'], 'dealer_callback')
        self.assertNotIn('boat_profile_id', calls[0]['payload'])

    def test_dealer_enquiry_requires_event_ack(self):
        data = self.visit()
        data['form_type'] = 'dealer_enquiry'
        status, _, _ = self.run_proxy(data, dict(ok=True, order_id=23))
        self.assertEqual(status, 502)

    def dealer_photo(self):
        import base64
        content = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=')
        path = self.root / 'boat.png'
        path.write_bytes(content)
        return {'photo': {'tmp_name': str(path), 'name': 'boat.png', 'error': 0, 'size': len(content)}}

    def test_photo_is_sent_to_dealer_and_acknowledged(self):
        data = self.visit()
        data['form_type'] = 'dealer_enquiry'
        status, _, calls = self.run_proxy(data, dict(ok=True, order_id=23, event_id=41, photo_received=True), files=self.dealer_photo())
        self.assertEqual(status, 202)
        self.assertTrue(calls[0]['url'].endswith('/dealer-leads'))
        self.assertEqual(calls[0]['payload']['photo']['content_type'], 'image/png')
        self.assertTrue(calls[0]['payload']['photo']['data'])

    def test_photo_cannot_be_silently_discarded(self):
        data = self.visit()
        data['form_type'] = 'dealer_enquiry'
        status, _, _ = self.run_proxy(data, dict(ok=True, order_id=23, event_id=41), files=self.dealer_photo())
        self.assertEqual(status, 502)

if __name__ == '__main__':
    unittest.main()
