$base = "http://localhost:3000/expenses"
function Send-Get($label, $query) {
  Write-Host $label
  curl.exe -s -w "`nstatus: %{http_code}`n" "$base$query"
}
Send-Get "1 default" ""
Send-Get "2 amount asc" "?sort=amount&order=asc"
Send-Get "3 name asc" "?sort=name&order=asc"
Send-Get "4 bad sort" "?sort=banana"
Send-Get "5 bad order" "?sort=amount&order=sideways"
Send-Get "6 injection try" "?sort=amount;DELETE"
Send-Get "7 sneaky word" "?sort=toString"