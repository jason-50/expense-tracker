$food = ((curl.exe -s http://localhost:3000/categories | ConvertFrom-Json) | Where-Object { $_.name -eq "Food" }).category_id
@{ name = "Temp"; amount = 1.5; date = "2026-12-17"; category_id = $food } | ConvertTo-Json | Set-Content body-tmp.json
$created = curl.exe -s -X POST http://localhost:3000/expenses -H "Content-Type: application/json" -d "@body-tmp.json" | ConvertFrom-Json
$id = $created.expense_id
Write-Host "created: $id"

Write-Host "1 delete it"
curl.exe -s -w "`nstatus: %{http_code}`n" -X DELETE "http://localhost:3000/expenses/$id"
Write-Host "2 delete it again"
curl.exe -s -w "`nstatus: %{http_code}`n" -X DELETE "http://localhost:3000/expenses/$id"
Write-Host "3 not a uuid"
curl.exe -s -w "`nstatus: %{http_code}`n" -X DELETE "http://localhost:3000/expenses/banana"
Write-Host "4 valid uuid that never existed"
curl.exe -s -w "`nstatus: %{http_code}`n" -X DELETE "http://localhost:3000/expenses/00000000-0000-0000-0000-000000000000"
Write-Host "5 DELETE with no id at all"
curl.exe -s -w "`nstatus: %{http_code}`n" -X DELETE "http://localhost:3000/expenses"