<?php
// GET  : захиалагдсан цагуудыг буцаана  -> book.php?doctor=1&date=2026-12-03
// POST : шинэ цаг бүртгэнэ (data/appointments.json файлд хадгална)
header('Content-Type: application/json; charset=utf-8');
$file = __DIR__ . '/../data/appointments.json';
$all  = file_exists($file) ? (json_decode(file_get_contents($file), true) ?: []) : [];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $taken = [];
    foreach ($all as $a) {
        if ($a['doctor'] === ($_GET['doctor'] ?? '') && $a['date'] === ($_GET['date'] ?? '')) $taken[] = $a['time'];
    }
    echo json_encode(['taken' => $taken]);
    exit;
}

$f = fn($k) => trim($_POST[$k] ?? '');
$d = [
    'doctor' => $f('doctor'), 'date' => $f('date'), 'time' => $f('time'),
    'name'   => htmlspecialchars($f('name')),
    'regno'  => mb_strtoupper($f('regno')),
    'phone'  => $f('phone'),
    'note'   => htmlspecialchars($f('note')),
];

if (!$d['doctor'] || !$d['date'] || !$d['time'] || !$d['name']
    || !preg_match('/^[А-ЯӨҮЁ]{2}\d{8}$/u', $d['regno'])
    || !preg_match('/^\d{8}$/', $d['phone'])) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'message' => 'Мэдээлэл буруу байна. Регистр, утсаа шалгана уу.']);
    exit;
}

foreach ($all as $a) {
    if ($a['doctor'] === $d['doctor'] && $a['date'] === $d['date'] && $a['time'] === $d['time']) {
        echo json_encode(['ok' => false, 'message' => 'Энэ цаг аль хэдийн захиалагдсан байна.']);
        exit;
    }
}

$all[] = $d;
file_put_contents($file, json_encode($all, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
echo json_encode(['ok' => true, 'message' => 'Таны цаг амжилттай бүртгэгдлээ.']);
