$summary = curl.exe -s http://localhost:3000/expenses/summary | ConvertFrom-Json
$all = curl.exe -s http://localhost:3000/expenses | ConvertFrom-Json

[decimal]$sumTotal = 0; [int]$sumCount = 0
foreach ($row in $summary) { $sumTotal += [decimal]$row.total; $sumCount += [int]$row.expense_count }

[decimal]$listTotal = 0
foreach ($row in $all) { $listTotal += [decimal]$row.amount }

if ($sumTotal -eq $listTotal) { "PASS total $sumTotal" } else { "FAIL total: summary $sumTotal, list $listTotal" }
if ($sumCount -eq $all.Count) { "PASS count $sumCount" } else { "FAIL count: summary $sumCount, list $($all.Count)" }