<?php
// Receives the website forms and emails each request from this web host.
// Addresses are set in send-config.php.
declare(strict_types=1);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function finish(int $status, bool $success, string $message = ''): void
{
    http_response_code($status);
    echo json_encode(['success' => $success, 'message' => $message]);
    exit;
}

function field(string $name): string
{
    $value = $_POST[$name] ?? '';
    return is_string($value) ? trim($value) : '';
}

function encodeHeader(string $text): string
{
    return '=?UTF-8?B?' . base64_encode($text) . '?=';
}

// Counts requests in a temporary file. Addresses are stored only as hashes.
function overLimit(string $key, int $limit, int $seconds): bool
{
    $log = sys_get_temp_dir() . '/ideas-form-' . hash('sha256', __DIR__ . $key);
    $times = is_file($log) ? array_map('intval', file($log, FILE_IGNORE_NEW_LINES) ?: []) : [];
    $recent = array_filter($times, fn (int $time): bool => $time > time() - $seconds);
    if (count($recent) >= $limit) {
        return true;
    }
    $recent[] = time();
    @file_put_contents($log, implode("\n", $recent), LOCK_EX);
    return false;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    finish(405, false, 'Only POST is allowed.');
}
// Accept only forms on this website.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && preg_replace('#^https?://#i', '', $origin) !== ($_SERVER['HTTP_HOST'] ?? '')) {
    finish(403, false, 'Not allowed.');
}
if (!is_file(__DIR__ . '/send-config.php')) {
    error_log('Website form: send-config.php is missing.');
    finish(500, false, 'The form is not set up.');
}
$config = require __DIR__ . '/send-config.php';

// Hidden field that only bots fill in.
if (field('botcheck') !== '') {
    finish(400, false, 'Rejected.');
}

$name = field('name');
$email = field('email');
$phone = field('phone');
$service = field('service');
$message = field('message');
$services = ['Notary Public Services', 'Real Estate & Timeshare Closings', 'Consultancy Services', 'Not sure / other'];

$valid = preg_match('/^[^\p{C}\d]{2,80}$/u', $name)
    && strlen($email) <= 254 && filter_var($email, FILTER_VALIDATE_EMAIL)
    && ($phone === '' || preg_match('/^\+?[\d ().-]{7,30}$/', $phone))
    && in_array($service, $services, true)
    && preg_match('/^.{10,3000}$/su', $message);
if (!$valid) {
    finish(422, false, 'Please check the form and try again.');
}

// At most 5 requests per visitor every 10 minutes, and 60 an hour in total.
// Behind Cloudflare every visitor shares REMOTE_ADDR, so use the address it passes on.
$visitor = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? '';
if (overLimit($visitor, 5, 600) || overLimit('everyone', 60, 3600)) {
    finish(429, false, 'Too many requests.');
}

$body = "Name: $name\nEmail: $email\nPhone: " . ($phone ?: 'Not provided') . "\nService: $service\n\n$message\n";
$headers = [
    'From' => encodeHeader('Ideas Business website') . " <{$config['from']}>",
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'base64',
];
$sent = mail($config['to'], encodeHeader("Website request: $service"), chunk_split(base64_encode($body)), $headers, '-f' . $config['from']);
if (!$sent) {
    error_log('Website form: the mail server did not accept the message.');
    finish(502, false, 'The email could not be sent.');
}
finish(200, true);
