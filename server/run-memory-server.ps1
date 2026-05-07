$env:MONGODB_URI = " "
$env:PORT = "8081"
Set-Location $PSScriptRoot
node src/index.js
