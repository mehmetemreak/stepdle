[CmdletBinding()]
param(
    [ValidateSet('review', 'design')]
    [string]$Mode = 'review',

    [Parameter(Mandatory = $true)]
    [string]$Task,

    [string]$DiffRef = '',

    [string[]]$Files = @(),

    [ValidateSet('low', 'medium', 'high')]
    [string]$Effort = 'medium',

    [string]$Model = 'sonnet',

    [switch]$IncludeHandoff
)

$ErrorActionPreference = 'Stop'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding  = $utf8NoBom
[Console]::OutputEncoding = $utf8NoBom
$OutputEncoding           = $utf8NoBom

function Invoke-Git {
    param([string[]]$GitArgs)

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = 'git'
    $quoted = $GitArgs | ForEach-Object {
        if ($_ -match '[\s"]') {
            '"' + ($_ -replace '"', '\"') + '"'
        } else {
            $_
        }
    }
    $psi.Arguments = ($quoted -join ' ')
    $psi.WorkingDirectory = (Get-Location).Path
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = $utf8NoBom
    $psi.StandardErrorEncoding = $utf8NoBom
    $psi.CreateNoWindow = $true

    $proc = New-Object System.Diagnostics.Process
    $proc.StartInfo = $psi
    $errTask = $null
    try {
        [void]$proc.Start()
        $errTask = $proc.StandardError.ReadToEndAsync()
        $stdout = $proc.StandardOutput.ReadToEnd()
        $proc.WaitForExit()
        $stderr = $errTask.GetAwaiter().GetResult()
        return [PSCustomObject]@{
            ExitCode = $proc.ExitCode
            StdOut   = $stdout
            StdErr   = $stderr
        }
    } finally {
        $proc.Dispose()
    }
}

$normalizedFiles = New-Object System.Collections.Generic.List[string]
foreach ($entry in $Files) {
    foreach ($part in ($entry -split ',')) {
        $trimmed = $part.Trim()
        if ($trimmed -ne '') {
            $normalizedFiles.Add($trimmed)
        }
    }
}

$modeInstructions = if ($Mode -eq 'review') {
    @'
Mode: REVIEW. Output ONLY these 3 concise sections (no intro, no filler):
### 1. Missing Tests / Edge Cases
### 2. UX / Frontend Friction
### 3. Top 3 Priority Fixes
(For each fix: P1-P3, defect, file:line, smallest acceptable fix, and "Done when" criterion.)
'@
} else {
    @'
Mode: DESIGN. Apply your local skills (`craft`, `ux-heuristics-review`, `accessibility`) as relevant.
Output concise, concrete specs only: layout/hierarchy, exact CSS token/rule changes, ARIA/keyboard behavior, and microcopy. Never dump full replacement files.
'@
}

$sections = New-Object System.Collections.Generic.List[string]
$sections.Add('Follow CLAUDE.md. You are strictly read-only (never propose writing files yourself). Skip docs/ and full-file scans unless required by the task. Keep output terse.')
$sections.Add($modeInstructions)
$sections.Add("Task:`n$Task")

if ($normalizedFiles.Count -gt 0) {
    $fileList = ($normalizedFiles | ForEach-Object { "- $_" }) -join "`n"
    $sections.Add("Target files / line hints:`n$fileList")
}

if ($IncludeHandoff) {
    $handoffPath = Join-Path (Get-Location) 'HANDOFF.md'
    if (Test-Path $handoffPath) {
        $handoffContent = Get-Content -Path $handoffPath -Raw -Encoding UTF8
        $sections.Add("HANDOFF.md:`n$handoffContent")
    } else {
        $sections.Add("HANDOFF.md: (not found)")
    }
}

if ($DiffRef -ne '') {
    $diffArgs = switch ($DiffRef) {
        'working' { @('diff') }
        'staged'  { @('diff', '--cached') }
        default   { @('diff', $DiffRef) }
    }
    $diffRes = Invoke-Git -GitArgs @($diffArgs)
    if ($diffRes.ExitCode -ne 0) {
        $msg = if ($diffRes.StdErr -and $diffRes.StdErr.Trim() -ne '') {
            $diffRes.StdErr.TrimEnd()
        } else {
            "git $($diffArgs -join ' ') exited with code $($diffRes.ExitCode)."
        }
        [Console]::Error.WriteLine($msg)
        exit $diffRes.ExitCode
    }

    $statusRes = Invoke-Git -GitArgs @('status', '--porcelain')
    if ($statusRes.ExitCode -eq 0 -and $statusRes.StdOut) {
        $untracked = @(
            ($statusRes.StdOut -split "`r?`n") |
            Where-Object { $_ -match '^\?\? ' } |
            ForEach-Object { $_.Substring(3).Trim() }
        )
        if ($untracked.Count -gt 0) {
            [Console]::Error.WriteLine("Warning: untracked files not included in diff: $($untracked -join ', ')")
        }
    }

    $diffText = $diffRes.StdOut.TrimEnd()
    if ($diffText -eq '') {
        $diffText = '(no diff)'
    }
    $sections.Add("Diff ($DiffRef):`n``````diff`n$diffText`n``````")
}

$prompt = $sections -join "`n`n"

$prompt | & claude -p `
    --permission-mode plan `
    --permission-prompts none `
    --disallowedTools "Edit,Write,NotebookEdit,Bash,PowerShell" `
    --no-session-persistence `
    --model $Model `
    --effort $Effort

exit $LASTEXITCODE
