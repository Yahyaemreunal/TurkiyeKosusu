param(
    [int]$Port = 8123
)

$Root = [System.IO.Path]::GetFullPath($PSScriptRoot)
$Prefix = "http://127.0.0.1:$Port/"

$MimeTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.mjs'  = 'application/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.glb'  = 'model/gltf-binary'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.svg'  = 'image/svg+xml'
}

$LeaderboardPath = Join-Path $Root 'leaderboard.json'
$LeaderboardLock = New-Object System.Object

function Get-LeaderboardEntries {
    if (-not (Test-Path $LeaderboardPath -PathType Leaf)) {
        return @()
    }
    try {
        $Raw = [System.IO.File]::ReadAllText($LeaderboardPath, [System.Text.Encoding]::UTF8)
        if ([string]::IsNullOrWhiteSpace($Raw)) { return @() }
        $Parsed = $Raw | ConvertFrom-Json
        if ($null -eq $Parsed) { return @() }
        if ($Parsed.entries) { return @($Parsed.entries) }
        return @($Parsed)
    } catch {
        return @()
    }
}

function Save-LeaderboardEntries([object[]]$Entries) {
    $Wrapper = @{ entries = @($Entries) }
    $Json = $Wrapper | ConvertTo-Json -Depth 4
    [System.IO.File]::WriteAllText($LeaderboardPath, $Json, [System.Text.Encoding]::UTF8)
}

function Send-JsonResponse($Response, [int]$StatusCode, $PayloadObj) {
    $Json = $PayloadObj | ConvertTo-Json -Depth 5
    $Bytes = [System.Text.Encoding]::UTF8.GetBytes($Json)
    try {
        $Response.StatusCode = $StatusCode
        $Response.ContentType = 'application/json; charset=utf-8'
        $Response.Headers['Cache-Control'] = 'no-store'
        $Response.ContentLength64 = $Bytes.Length
        $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
        $Response.Close()
    } catch {
        try { $Response.Abort() } catch {}
    }
}

function Invoke-HttpRequest($Context) {
    $RelPath = [System.Uri]::UnescapeDataString($Context.Request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrWhiteSpace($RelPath)) {
        $RelPath = 'index.html'
    }

    if ($RelPath -eq 'api/leaderboard') {
        $Method = $Context.Request.HttpMethod.ToUpperInvariant()
        if ($Method -eq 'GET') {
            $Entries = @()
            [System.Threading.Monitor]::Enter($LeaderboardLock)
            try {
                $Entries = @(Get-LeaderboardEntries | Select-Object -First 15)
            } finally {
                [System.Threading.Monitor]::Exit($LeaderboardLock)
            }
            Send-JsonResponse $Context.Response 200 @{ ok = $true; entries = $Entries }
            return
        } elseif ($Method -eq 'POST') {
            try {
                $Reader = New-Object System.IO.StreamReader($Context.Request.InputStream, [System.Text.Encoding]::UTF8)
                $Body = $Reader.ReadToEnd()
                $Reader.Dispose()
                if ($Body.Length -gt 4096) {
                    Send-JsonResponse $Context.Response 413 @{ ok = $false; error = 'Payload too large' }
                    return
                }
                $Data = $Body | ConvertFrom-Json
                $RawName = [string]$Data.name
                $CleanName = ($RawName -replace '[<>\r\n\t]', '').Trim()
                if ([string]::IsNullOrWhiteSpace($CleanName)) { $CleanName = 'Gezgin' }
                if ($CleanName.Length -gt 20) { $CleanName = $CleanName.Substring(0, 20) }

                $Score = [int][Math]::Max(0, [Math]::Min(99999999, [double]$Data.score))
                $Distance = [int][Math]::Max(0, [Math]::Min(9999999, [double]$Data.distance))
                $CountryId = ([string]$Data.countryId).ToLowerInvariant()
                if ($CountryId -notmatch '^[a-z]{2,4}$') { $CountryId = 'tr' }
                $CountryName = ([string]$Data.countryName).Trim()
                if ([string]::IsNullOrWhiteSpace($CountryName)) { $CountryName = 'Türkiye' }
                if ($CountryName.Length -gt 24) { $CountryName = $CountryName.Substring(0, 24) }

                $TopEntries = @()
                [System.Threading.Monitor]::Enter($LeaderboardLock)
                try {
                    $List = [System.Collections.ArrayList]::new()
                    foreach ($item in (Get-LeaderboardEntries)) { [void]$List.Add($item) }
                    if ($Score -gt 0) {
                        [void]$List.Add([PSCustomObject]@{
                            name        = $CleanName
                            score       = $Score
                            distance    = $Distance
                            countryId   = $CountryId
                            countryName = $CountryName
                            date        = (Get-Date).ToString('dd.MM.yyyy')
                        })
                    }
                    $TopEntries = @($List | Sort-Object -Property @{Expression={ [int]$_.score }; Descending=$true}, @{Expression={ [int]$_.distance }; Descending=$true} | Select-Object -First 20)
                    Save-LeaderboardEntries $TopEntries
                } finally {
                    [System.Threading.Monitor]::Exit($LeaderboardLock)
                }
                Send-JsonResponse $Context.Response 200 @{ ok = $true; entries = @($TopEntries | Select-Object -First 15) }
            } catch {
                Send-JsonResponse $Context.Response 400 @{ ok = $false; error = 'Invalid JSON' }
            }
            return
        } else {
            Send-JsonResponse $Context.Response 405 @{ ok = $false; error = 'Method not allowed' }
            return
        }
    }

    $TargetPath = [System.IO.Path]::GetFullPath((Join-Path $Root ($RelPath -replace '/', '\')))
    if (-not $TargetPath.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $TargetPath -PathType Leaf)) {
        $Context.Response.StatusCode = 404
        $Context.Response.Close()
        return
    }

    $Ext = [System.IO.Path]::GetExtension($TargetPath).ToLowerInvariant()
    $Context.Response.ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { 'application/octet-stream' }
    $Context.Response.Headers['Cache-Control'] = 'no-store'

    $Bytes = [System.IO.File]::ReadAllBytes($TargetPath)
    $Context.Response.ContentLength64 = $Bytes.Length
    $Context.Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    $Context.Response.OutputStream.Close()
}

$Listener = [System.Net.HttpListener]::new()
$Listener.Prefixes.Add($Prefix)
$Listener.Start()
Write-Output "Turkiye Kosusu WebPrototype sunucusu calisiyor: $Prefix"

try {
    while ($Listener.IsListening) {
        $Context = $Listener.GetContext()
        try {
            Invoke-HttpRequest $Context
        } catch {
            # İstemci bağlantıyı erken kapattığında sunucunun çökmesini önle
            try { $Context.Response.Abort() } catch {}
        }
    }
}
finally {
    $Listener.Stop()
    $Listener.Close()
}
