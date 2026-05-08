<?php
// 強制顯示 PHP 錯誤以利排查
ini_set('display_errors', 1);
error_reporting(E_ALL);

header('Content-Type: application/json');

// 檢查 vendor 資料夾是否正確安裝[cite: 6]
$autoload_path = __DIR__ . '/vendor/autoload.php';
if (!file_exists($autoload_path)) {
    echo json_encode(["error" => "環境配置錯誤：找不到 vendor 目錄。請在終端機執行 composer install"]);
    exit;
}

require $autoload_path;
use PhpOffice\PhpSpreadsheet\IOFactory;

if (!isset($_FILES['course_file'])) {
    echo json_encode(["error" => "伺服器未接收到檔案上傳"]);
    exit;
}

try {
    // 檢查檔案是否為臨時檔案且可讀取
    $tmpFile = $_FILES['course_file']['tmp_name'];
    if (!is_uploaded_file($tmpFile)) {
        throw new Exception("檔案上傳失敗或路徑非法");
    }

    $spreadsheet = IOFactory::load($tmpFile);
    $rows = $spreadsheet->getActiveSheet()->toArray();
    $data = [];
    $year = 1;

    foreach ($rows as $row) {
        $text = implode('', array_filter($row));
        if (strpos($text, '第一學年') !== false)
            $year = 1;
        elseif (strpos($text, '第二學年') !== false)
            $year = 2;
        // ... 其餘學年解析邏輯[cite: 6]

        if (empty($row[1]) || in_array($row[1], ['科目', '科目名稱', '小計']))
            continue;

        // 確保欄位解析索引與 Excel 格式相符[cite: 6]
        $data[] = [
            "year" => $year,
            "semester" => "上學期",
            "type" => trim($row[0] ?? ""),
            "name" => trim($row[1]),
            "credit" => (int) ($row[2] ?? 0)
        ];
    }
    echo json_encode($data);
} catch (Exception $e) {
    // 回傳具體的錯誤訊息到前端 Swal 彈窗[cite: 6, 7]
    echo json_encode(["error" => "解析異常：" . $e->getMessage()]);
}