# Render DOCX ke PDF lewat Word (COM).  powershell -File docs/ppt/render_docx.ps1 -Berkas <docx> -Pdf <keluaran.pdf>
param([string]$Berkas, [string]$Pdf)
$tmp = Join-Path $env:TEMP ("render_" + [guid]::NewGuid().ToString("N") + ".docx")
Copy-Item -LiteralPath $Berkas $tmp
$app = New-Object -ComObject Word.Application
$app.Visible = $false; $app.DisplayAlerts = 0
try {
  $doc = $app.Documents.Open($tmp, $false, $true, $false)
  $doc.SaveAs2($Pdf, 17)
  $doc.Close($false)
} finally { $app.Quit(); Remove-Item $tmp -ErrorAction SilentlyContinue }
