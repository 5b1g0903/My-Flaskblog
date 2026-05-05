<?php
// 自動讀取 vendor 資料夾下的套件[cite: 5]
if (!file_exists(__DIR__ . '/vendor/autoload.php')) {
    header('HTTP/1.1 500 Internal Server Error');
    echo json_encode(["error" => "找不到 vendor 目錄。請確保執行了 composer install"]);
    exit;
}

require __DIR__ . '/vendor/autoload.php';
use PhpOffice\PhpSpreadsheet\IOFactory;

header('Content-Type: application/json');

if (!isset($_FILES['course_file'])) {
    echo json_encode(["error" => "未接收到上傳檔案"]);
    exit;
}

try {
    $spreadsheet = IOFactory::load($_FILES['course_file']['tmp_name']);
    $rows = $spreadsheet->getActiveSheet()->toArray();
    $data = [];
    $year = 1;

    foreach ($rows as $row) {
        $text = implode('', array_filter($row));
        if (strpos($text, '第一學年') !== false) $year = 1;
        elseif (strpos($text, '第二學年') !== false) $year = 2;
        elseif (strpos($text, '第三學年') !== false) $year = 3;
        elseif (strpos($text, '第四學年') !== false) $year = 4;
        elseif (strpos($text, '第五學年') !== false) $year = 5;

        if (empty($row[1]) || in_array($row[1], ['科目', '科目名稱', '小計'])) continue;

        // 解析上學期課程[cite: 5]
        $data[] = [
            "year" => $year,
            "semester" => "上學期",
            "type" => trim($row[0] ?? ""),
            "name" => trim($row[1]),
            "credit" => (int)($row[2] ?? 0)
        ];

        // 解析下學期課程[cite: 5]
        if (!empty($row[7])) {
            $data[] = [
                "year" => $year,
                "semester" => "下學期",
                "type" => trim($row[6] ?? ""),
                "name" => trim($row[7]),
                "credit" => (int)($row[8] ?? 0)
            ];
        }
    }
    echo json_encode($data);
} catch (Exception $e) {
    echo json_encode(["error" => $e->getMessage()]);
}