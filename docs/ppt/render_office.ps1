# Render PPTX/DOCX ke gambar/PDF lewat Microsoft Office (COM).  Pemakaian:
#   powershell -File docs/ppt/render_office.ps1 -Berkas <path> -Keluar <folder>
param([string]$Berkas, [string]$Keluar)
New-Item -ItemType Directory -Force $Keluar | Out-Null
$Berkas = (Resolve-Path $Berkas).Path; $Keluar = (Resolve-Path $Keluar).Path
if ($Berkas -like "*.pptx") {
  $app = New-Object -ComObject PowerPoint.Application
  $pres = $app.Presentations.Open($Berkas, $true, $false, $false)
  $pres.Export($Keluar, "PNG", 1600, 900)
  $pres.Close(); $app.Quit()
} else {
  $app = New-Object -ComObject Word.Application; $app.Visible = $false
  $doc = $app.Documents.Open($Berkas, $false, $true)
  $doc.ExportAsFixedFormat((Join-Path $Keluar "laporan.pdf"), 17)
  $doc.Close($false); $app.Quit()
}
