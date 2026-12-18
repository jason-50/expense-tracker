$url = "http://localhost:3000/categories"

'{"name": "Rent"}'    | Set-Content t1.json
'{"name": "   "}'     | Set-Content t2.json
'{"name": Food'       | Set-Content t4.json
'{"name": "Food"}'    | Set-Content t5.json

Write-Host "TEST 1: new category"
curl.exe -s -w "`nstatus: %{http_code}`n" -X POST $url -H "Content-Type: application/json" -d "@t1.json"

Write-Host "TEST 2: blank name"
curl.exe -s -w "`nstatus: %{http_code}`n" -X POST $url -H "Content-Type: application/json" -d "@t2.json"

Write-Host "TEST 3: no body at all"
curl.exe -s -w "`nstatus: %{http_code}`n" -X POST $url -H "Content-Type: application/json"

Write-Host "TEST 4: broken JSON"
curl.exe -s -w "`nstatus: %{http_code}`n" -X POST $url -H "Content-Type: application/json" -d "@t4.json"

Write-Host "TEST 5: duplicate name"
curl.exe -s -w "`nstatus: %{http_code}`n" -X POST $url -H "Content-Type: application/json" -d "@t5.json"

Write-Host "TEST 6: GET on the same address"
curl.exe -s -w "`nstatus: %{http_code}`n" $url