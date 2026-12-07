<?php

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

const LENIO_TO   = 'info@leniogroup.com, admin@leniogroup.com';
const LENIO_FROM = 'admin@leniogroup.com';
const LENIO_NAME = 'Lenio Group';
const FORM_ID    = 'lenio-quote';
const SERVICES   = ['Structural Design', 'Structural Survey', 'Party Wall Survey', 'Rebar Detailing', 'Not sure yet'];

function reply($ok, $error = '', $code = 200) {
  http_response_code($code);
  echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => $error]);
  exit;
}

function line($v, $max) {
  $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string)$v);
  return mb_substr(trim($v), 0, $max);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') reply(false, 'Please send the form from the website.', 405);

if (!empty($_POST['website'])) reply(true);

$formId  = line($_POST['form_id'] ?? '', 40);
$place   = line($_POST['placement'] ?? '', 20);
$page    = line($_POST['page'] ?? '', 200);
$first   = line($_POST['first_name'] ?? '', 60);
$last    = line($_POST['last_name'] ?? '', 60);
$name    = trim("$first $last");
$email   = line($_POST['email'] ?? '', 150);
$phone   = line($_POST['phone'] ?? '', 30);
$service = line($_POST['service'] ?? '', 40);
$message = mb_substr(trim(str_replace("\r", '', (string)($_POST['message'] ?? ''))), 0, 3000);

if ($formId !== FORM_ID) reply(false, 'Please send the form from the website.', 400);
if ($first === '') reply(false, 'Enter your first name.', 422);
if ($last === '') reply(false, 'Enter your last name.', 422);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) reply(false, 'Enter a valid email address.', 422);
if (strlen(preg_replace('/\D/', '', $phone)) < 10) reply(false, 'Enter a phone number with at least 10 digits.', 422);
if (!in_array($service, SERVICES, true)) reply(false, 'Choose how we can help.', 422);
if (mb_strlen($message) < 10) reply(false, 'Tell us a little about your project.', 422);
if ($place !== 'popup' && $place !== 'page') $place = 'unknown';

$from = 'From: ' . LENIO_NAME . ' <' . LENIO_FROM . '>';
$base = ["MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: 8bit"];

$toLenio = "New quote request from the website\n\n"
  . "Name: $name\nEmail: $email\nPhone: $phone\nService: $service\n\nProject details:\n$message\n\n"
  . "Form: " . FORM_ID . " ($place)\nSent from: $page\nTime: " . date('j M Y, H:i') . "\n";
$sent = mail(LENIO_TO, '=?UTF-8?B?' . base64_encode("Quote request: $name, $service") . '?=', $toLenio,
  implode("\r\n", array_merge($base, [$from, "Reply-To: $name <$email>"])));
if (!$sent) reply(false, 'Your request could not be sent. Please call us on +44 20 4558 8272.', 500);

$toVisitor = "Dear $first,\n\nThank you for your quote request. Our expert team will get back to you shortly.\n\n"
  . "Your details:\nPhone: $phone\nService: $service\n\nProject details:\n$message\n\n"
  . "If it is urgent, call us on +44 20 4558 8272.\n\nLenio Group\n5a-7a St. James's Road, Croydon, CR0 2SB\nhttps://leniogroup.com/\n";
mail($email, '=?UTF-8?B?' . base64_encode('We have received your quote request') . '?=', $toVisitor,
  implode("\r\n", array_merge($base, [$from])));

reply(true);
