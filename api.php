<?php
// 環境：Apache/2.4.52 (Win32) PHP/8.1.3
header('Content-Type: application/json');

$host = 'localhost';
$db   = 'course_planner';
$user = 'root';
$pass = '';

try {
    $conn = new mysqli($host, $user, $pass, $db);
    
    // 查詢特定學年的課程 (對應 Excel 中的年級)
    $year = $_GET['year'] ?? 1;
    $sql = "SELECT course_name, category, credits, hours FROM courses WHERE year_level = ?";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $year);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $courses = [];
    while($row = $result->fetch_assoc()) {
        $courses[] = $row;
    }
    
    echo json_encode($courses);

} catch (mysqli_sql_exception $e) {
    // 處理您之前遇到的 mysqli 錯誤
    http_response_code(500);
    echo json_encode(["error" => "資料庫連線失敗: " . $e->getMessage()]);
}
?>