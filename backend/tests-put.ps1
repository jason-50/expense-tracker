$cats = curl.exe -s http://localhost:3000/categories | ConvertFrom-Json
$food = ($cats | Where-Object { $_.name -eq "Food" }).category_id
$transport = ($cats | Where-Object { $_.name -eq "Transport" }).category_id

function Send-Put($label, $id, $obj) {
  Write-Host $label
  $obj | ConvertTo-Json | Set-Content body-tmp.json
  curl.exe -s -w "`nstatus: %{http_code}`n" -X PUT "http://localhost:3000/expenses/$id" -H "Content-Type: application/json" -d "@body-tmp.json"
}

@{ name = "EditMe"; amount = 5; date = "2026-12-22"; category_id = $food } | ConvertTo-Json | Set-Content body-tmp.json
$id = (curl.exe -s -X POST http://localhost:3000/expenses -H "Content-Type: application/json" -d "@body-tmp.json" | ConvertFrom-Json).expense_id
Write-Host "created: $id"

Send-Put "1 valid update"        $id @{ name = "EditMe v2"; amount = 7.25; date = "2026-12-23"; category_id = $transport }
Send-Put "2 unknown id"          "00000000-0000-0000-0000-000000000000" @{ name = "X"; amount = 1; date = "2026-12-23"; category_id = $food }
Send-Put "3 not a uuid"          "banana" @{ name = "X"; amount = 1; date = "2026-12-23"; category_id = $food }
Send-Put "4 bad amount"          $id @{ name = "EditMe"; amount = "x"; date = "2026-12-23"; category_id = $food }
Send-Put "5 category not found"  $id @{ name = "EditMe"; amount = 1; date = "2026-12-23"; category_id = "00000000-0000-0000-0000-000000000000" }
Send-Put "6 empty body"          $id @{}

Write-Host "cleanup"
curl.exe -s -w "`nstatus: %{http_code}`n" -X DELETE "http://localhost:3000/expenses/$id"