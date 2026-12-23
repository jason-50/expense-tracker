$url = "http://localhost:3000/expenses"
$food = ((curl.exe -s http://localhost:3000/categories | ConvertFrom-Json) | Where-Object { $_.name -eq "Food" }).category_id
Write-Host "food id: $food"
function Send-Test($label, $obj) {
  Write-Host $label
  $obj | ConvertTo-Json | Set-Content body-tmp.json
  curl.exe -s -w "`nstatus: %{http_code}`n" -X POST $url -H "Content-Type: application/json" -d "@body-tmp.json"
}


$response = Send-Test "1 valid"         @{ name = "Coffee"; amount = 4.5; date = "2026-12-16"; category_id = $food }
$response
$id = ($response[0] | ConvertFrom-Json).expense_id

Send-Test "2 blank name"                @{ name = "  ";     amount = 4.5; date = "2026-12-16"; category_id = $food }
Send-Test "3 amount as text"            @{ name = "Coffee"; amount = "4.5"; date = "2026-12-16"; category_id = $food }
Send-Test "4 negative amount"           @{ name = "Coffee"; amount = -4;  date = "2026-12-16"; category_id = $food }
Send-Test "5 amount too big"            @{ name = "Coffee"; amount = 123456.78; date = "2026-12-16"; category_id = $food }
Send-Test "6 wrong date shape"          @{ name = "Coffee"; amount = 4.5; date = "16/12/2026"; category_id = $food }
Send-Test "7 impossible date"           @{ name = "Coffee"; amount = 4.5; date = "2026-02-30"; category_id = $food }
Send-Test "8 category is not a uuid"    @{ name = "Coffee"; amount = 4.5; date = "2026-12-16"; category_id = "banana" }
Send-Test "9 category does not exist"   @{ name = "Coffee"; amount = 4.5; date = "2026-12-16"; category_id = "00000000-0000-0000-0000-000000000000" }

# new: delete the row test 1 created
Write-Host "cleanup"
curl.exe -s -w "`nstatus: %{http_code}`n" -X DELETE "$url/$id"